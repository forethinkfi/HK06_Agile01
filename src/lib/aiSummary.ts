/**
 * Gemini 사건 요약의 질문 만들기·응답 검사 (순수 함수, 단위 테스트 대상).
 * 네트워크 호출은 src/services/aiSummary.ts 에 있다.
 */
import type { Claim, ClaimLabel, ClaimSection } from "../types/domain.ts";

export interface SummaryArticle {
  number: number;
  id: string;
  title: string;
  publisher: string;
  publishedAt: string;
  fact: string | null;
  context: string | null;
  impact: string | null;
}

const SECTIONS: ClaimSection[] = ["change", "background", "outlook"];
const LABELS: ClaimLabel[] = ["fact", "analysis", "forecast"];
export const MAX_SENTENCE = 160;

/** RAG 로 찾은 본문 문단 (근거 기사 번호가 있으면 그 번호로 인용할 수 있다) */
export interface PromptExcerpt {
  number: number | null;
  title: string;
  text: string;
}

export function buildSummaryPrompt(eventTitle: string, articles: SummaryArticle[], excerpts: PromptExcerpt[] = []): string {
  const list = articles
    .map((a) =>
      [
        `[${a.number}] ${a.title} (${a.publisher}, ${a.publishedAt})`,
        a.fact && `- 사실: ${a.fact}`,
        a.context && `- 맥락: ${a.context}`,
        a.impact && `- 영향: ${a.impact}`,
      ]
        .filter(Boolean)
        .join("\n"),
    )
    .join("\n\n");
  const extra = excerpts.length
    ? `\n\n참고 본문 발췌 (sources 에는 대괄호 안 근거 기사 번호만 쓸 수 있다. [참고] 문단은 배경 이해에만 쓴다):\n${excerpts
        .map((e) => `- ${e.number ? `[${e.number}]` : "[참고]"} ${e.title}: ${e.text}`)
        .join("\n")}`
    : "";
  return `너는 산업 뉴스 편집자다. 아래 사건과 근거 기사만 보고 사건 요약을 쓴다.

사건: ${eventTitle}

근거 기사:
${list}${extra}

규칙:
- 근거 기사와 참고 본문 발췌에 적힌 내용만 쓴다. 기사에 없는 숫자·사실·추측을 만들지 않는다.
- 세 구분을 하나씩 쓴다: change(핵심 변화), background(변화 배경), outlook(향후 전망).
- 각 문장은 한국어 해요체 한두 문장, ${MAX_SENTENCE}자 이내.
- background 는 기사가 밝힌 이유만 전한다. 다른 사건이 원인이라고 단정하지 않는다.
- outlook 은 아직 일어나지 않은 일이므로 label 을 forecast 로 한다.
- label: 확인된 사실이면 fact, 해석이면 analysis, 예상이면 forecast.
- sources 에는 그 문장의 근거가 된 기사 번호(대괄호 안 숫자)만 넣는다. 최소 1개.
- 기사 문장을 그대로 베끼지 말고 짧게 다시 쓴다.

JSON 으로만 답한다:
{"claims":[{"section":"change","label":"fact","text":"...","sources":[1,2]},{"section":"background",...},{"section":"outlook",...}]}`;
}

/** Gemini 가 지켜야 할 응답 형식 (OpenAPI 스키마 일부) */
export const SUMMARY_SCHEMA = {
  type: "OBJECT",
  properties: {
    claims: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          section: { type: "STRING", enum: SECTIONS },
          label: { type: "STRING", enum: LABELS },
          text: { type: "STRING" },
          sources: { type: "ARRAY", items: { type: "INTEGER" } },
        },
        required: ["section", "label", "text", "sources"],
      },
    },
  },
  required: ["claims"],
} as const;

/**
 * 응답 검사. 하나라도 어기면 null (화면은 기존 요약을 쓴다).
 * - 세 구분이 하나씩, 순서대로
 * - 근거 번호는 이 사건의 기사 번호만, 최소 1개
 * - 글자 수 제한, 빈 문장 금지
 */
export function parseSummary(raw: string, articles: SummaryArticle[]): Claim[] | null {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  const claims = (data as { claims?: unknown })?.claims;
  if (!Array.isArray(claims) || claims.length !== SECTIONS.length) return null;
  const byNumber = new Map(articles.map((a) => [a.number, a.id]));
  const out: Claim[] = [];
  for (const section of SECTIONS) {
    const c = claims.find((x) => x && typeof x === "object" && (x as { section?: unknown }).section === section) as
      | { label?: unknown; text?: unknown; sources?: unknown }
      | undefined;
    if (!c) return null;
    const text = typeof c.text === "string" ? c.text.trim() : "";
    if (!text || text.length > MAX_SENTENCE + 40) return null;
    if (!LABELS.includes(c.label as ClaimLabel)) return null;
    if (!Array.isArray(c.sources) || c.sources.length === 0) return null;
    const nums = [...new Set(c.sources)];
    if (!nums.every((n) => Number.isInteger(n) && byNumber.has(n as number))) return null;
    out.push({
      section,
      label: section === "outlook" ? "forecast" : (c.label as ClaimLabel),
      text,
      sourceArticleIds: (nums as number[]).sort((a, b) => a - b).map((n) => byNumber.get(n)!),
      aiSummary: true,
    });
  }
  return out;
}

/**
 * 모델 이름 목록에서 쓸 모델을 고른다.
 * 정식(이름에 preview·exp·lite 없음)을 먼저, 그중 버전 숫자가 큰 것, 같으면 이름이 짧은 것.
 */
export function pickBestModel(names: string[]): string | null {
  if (names.length === 0) return null;
  const version = (n: string) => Number(/gemini-(\d+(?:\.\d+)?)/.exec(n)?.[1] ?? 0);
  const unstable = (n: string) => /preview|exp|lite/.test(n);
  return [...names].sort(
    (a, b) =>
      Number(unstable(a)) - Number(unstable(b)) ||
      version(b) - version(a) ||
      a.length - b.length,
  )[0];
}
