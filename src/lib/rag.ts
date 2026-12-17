/**
 * 요약 재료 찾기 (RAG의 "찾기" 단계). 순수 함수, 외부 라이브러리 없음.
 *
 * 1년치 기사 데이터의 본문을 문단 단위로 자르고, 사건 제목·근거 기사 제목과 겹치는 낱말이 많은 문단을 고른다.
 * - 사건에 연결된 근거 기사의 문단을 먼저, 그다음 같은 시기의 다른 기사 문단을 쓴다.
 * - 고른 문단은 Gemini 에 넣는 재료로만 쓰고, 앱 화면이나 Supabase 에는 저장하지 않는다 (PRD 4장: 본문 저장 안 함).
 * 형태소 분석 대신 한국어 2글자 묶음(bigram)과 영문·숫자 낱말로 겹침을 센다. 조사·어미가 달라도 대체로 맞는다.
 */

export interface SourceDoc {
  /** 기사 데이터의 id (사건 근거 기사 id 와 같으면 연결된 기사로 본다) */
  id: string;
  title: string;
  publisher?: string;
  /** YYYY-MM-DD */
  publishedAt?: string;
  body: string;
}

export interface Excerpt {
  docId: string;
  title: string;
  publishedAt?: string;
  text: string;
  /** 사건의 근거 기사에서 나온 문단인지 */
  linked: boolean;
  score: number;
}

const MAX_PARAGRAPH = 600;
const MIN_PARAGRAPH = 40;

/** 낱말 조각: 영문·숫자 낱말(소문자) + 한글 2글자 묶음 */
export function terms(text: string): string[] {
  const out: string[] = [];
  for (const m of text.toLowerCase().matchAll(/[a-z0-9][a-z0-9.+-]*|[가-힣]+/g)) {
    const w = m[0];
    if (/^[가-힣]+$/.test(w)) {
      if (w.length === 1) continue;
      for (let i = 0; i < w.length - 1; i++) out.push(w.slice(i, i + 2));
    } else if (w.length >= 2) {
      out.push(w);
    }
  }
  return out;
}

/** 본문을 문단으로 자른다. 너무 긴 문단은 문장 경계에서 나눈다 */
export function paragraphs(body: string): string[] {
  const blocks = body
    .split(/\n\s*\n|\r?\n/)
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter((p) => p.length >= MIN_PARAGRAPH);
  const out: string[] = [];
  for (const b of blocks) {
    if (b.length <= MAX_PARAGRAPH) {
      out.push(b);
      continue;
    }
    let cur = "";
    for (const s of b.split(/(?<=[.!?。]|다\.)\s+/)) {
      if ((cur + " " + s).trim().length > MAX_PARAGRAPH && cur) {
        out.push(cur.trim());
        cur = s;
      } else cur = `${cur} ${s}`;
    }
    if (cur.trim().length >= MIN_PARAGRAPH) out.push(cur.trim().slice(0, MAX_PARAGRAPH));
  }
  return out;
}

/** 두 날짜가 몇 달 차이인지 (YYYY-MM-DD) */
function monthGap(a?: string, b?: string): number {
  if (!a || !b) return 0;
  const ma = Number(a.slice(0, 4)) * 12 + Number(a.slice(5, 7));
  const mb = Number(b.slice(0, 4)) * 12 + Number(b.slice(5, 7));
  return Math.abs(ma - mb);
}

/**
 * 사건에 맞는 문단을 고른다.
 * @param query 사건 제목 + 근거 기사 제목들
 * @param linkedIds 사건의 근거 기사 id
 * @param eventDate 사건 발생일. 연결되지 않은 기사는 앞뒤 maxMonthGap 달 안의 것만 본다
 */
export function selectExcerpts(
  docs: SourceDoc[],
  opts: { query: string; linkedIds: string[]; eventDate?: string; limit?: number; maxChars?: number; maxMonthGap?: number },
): Excerpt[] {
  const limit = opts.limit ?? 6;
  const maxChars = opts.maxChars ?? 3000;
  const maxGap = opts.maxMonthGap ?? 3;
  const linked = new Set(opts.linkedIds);
  const q = new Set(terms(opts.query));
  if (q.size === 0) return [];

  const candidates: Excerpt[] = [];
  for (const d of docs) {
    const isLinked = linked.has(d.id);
    if (!isLinked && monthGap(d.publishedAt, opts.eventDate) > maxGap) continue;
    for (const text of paragraphs(d.body)) {
      const t = terms(text);
      if (t.length === 0) continue;
      const hits = new Set(t.filter((x) => q.has(x))).size;
      if (hits === 0) continue;
      // 질문 낱말을 많이 덮을수록, 근거 기사일수록 점수가 높다
      const score = hits / q.size + (isLinked ? 0.5 : 0);
      candidates.push({ docId: d.id, title: d.title, publishedAt: d.publishedAt, text, linked: isLinked, score });
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  const picked: Excerpt[] = [];
  const perDoc = new Map<string, number>();
  let total = 0;
  for (const c of candidates) {
    if (picked.length >= limit) break;
    // 한 기사에서 2개까지만 (여러 기사를 고루 보게)
    const n = perDoc.get(c.docId) ?? 0;
    if (n >= 2) continue;
    if (total + c.text.length > maxChars) continue;
    picked.push(c);
    perDoc.set(c.docId, n + 1);
    total += c.text.length;
  }
  return picked;
}
