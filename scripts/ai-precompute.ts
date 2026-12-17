/**
 * 사건 요약을 미리 만든다 (Gemini + RAG). 화면은 저장된 요약을 바로 보여준다.
 *
 * 사용법 (.env.local 의 키를 쓴다):
 *   npm run ai:precompute                       미리보기만: data/review/ 에 확인용 CSV 를 만들고 저장은 하지 않음
 *   npm run ai:precompute -- --event <사건 id>  사건 하나만
 *   npm run ai:precompute -- --source data/raw/articles.jsonl   1년치 기사 본문으로 재료 보강 (RAG)
 *   npm run ai:precompute -- --write            Supabase claims 에 저장 (요약이 없는 사건만)
 *   npm run ai:precompute -- --write --overwrite  이미 요약이 있어도 다시 만들어 덮어씀 (팀이 확인한 문장도 지워짐)
 *   npm run ai:precompute -- --mock             Supabase 대신 저장소의 목업 데이터로 (연습용)
 *
 * 필요한 키: GEMINI_API_KEY, SUPABASE_URL, (--write 면) SUPABASE_SERVICE_ROLE_KEY
 * 저장되는 문장은 ai_summary=true, reviewed=false 라 화면에 'AI 요약 · 검토 전'으로 나온다.
 * 기사 본문은 Gemini 재료로만 쓰고 어디에도 저장하지 않는다. 키 값은 출력하지 않는다.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { buildSummaryPrompt, parseSummary, type PromptExcerpt, type SummaryArticle } from "../src/lib/aiSummary.ts";
import { generateSummaryJson } from "../src/lib/gemini.ts";
import { selectExcerpts, type SourceDoc } from "../src/lib/rag.ts";
import * as mock from "../src/data/mock/index.ts";
import type { Claim } from "../src/types/domain.ts";

// ───────── 옵션 ─────────
const args = process.argv.slice(2);
const flag = (name: string) => args.includes(`--${name}`);
const value = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
if (flag("help")) {
  console.log(readFileSync(new URL(import.meta.url), "utf8").split("*/")[0]);
  process.exit(0);
}
const WRITE = flag("write");
const OVERWRITE = flag("overwrite");
const USE_MOCK = flag("mock");
const ONLY_EVENT = value("event");
const SOURCE = value("source");

const GEMINI_KEY = process.env.GEMINI_API_KEY;
if (!GEMINI_KEY) fail("GEMINI_API_KEY 가 .env.local 에 있어야 해요.");
if (WRITE && USE_MOCK) fail("--mock 과 --write 는 함께 쓸 수 없어요.");

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

// ───────── 데이터 읽기 ─────────
interface EventRow {
  id: string;
  title: string;
  occurredAt: string;
  articles: SummaryArticle[];
  hasClaims: boolean;
}

async function loadEvents(): Promise<EventRow[]> {
  if (USE_MOCK) {
    return mock.events.map((e) => ({
      id: e.id,
      title: e.title,
      occurredAt: e.occurredAt,
      hasClaims: false,
      articles: e.articles.flatMap((l, i) => {
        const a = mock.articles.find((x) => x.id === l.articleId);
        return a ? [toSummaryArticle(a, i + 1)] : [];
      }),
    }));
  }
  const url = process.env.SUPABASE_URL;
  const key = WRITE ? process.env.SUPABASE_SERVICE_ROLE_KEY : process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) fail(`SUPABASE_URL 과 ${WRITE ? "SUPABASE_SERVICE_ROLE_KEY" : "SUPABASE_ANON_KEY"} 가 필요해요.`);
  const db = client(url, key);
  const all = async (table: string, order: string) => {
    const rows: Record<string, unknown>[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await db.from(table).select("*").order(order).range(from, from + 999);
      if (error) fail(`${table} 읽기 실패: ${error.message}`);
      rows.push(...(data ?? []));
      if (!data || data.length < 1000) return rows;
    }
  };
  const [events, links, articles, claims] = await Promise.all([
    all("events", "id"),
    all("event_articles", "position"),
    all("articles", "id"),
    all("claims", "position"),
  ]);
  const byId = new Map(articles.map((a) => [String(a.id), a]));
  return events
    .filter((e) => e.status !== "withdrawn")
    .map((e) => ({
      id: String(e.id),
      title: String(e.title),
      occurredAt: String(e.occurred_at),
      hasClaims: claims.some((c) => c.event_id === e.id),
      articles: links
        .filter((l) => l.event_id === e.id)
        .flatMap((l, i) => {
          const a = byId.get(String(l.article_id));
          return a
            ? [
                {
                  number: i + 1,
                  id: String(a.id),
                  title: String(a.title),
                  publisher: String(a.publisher),
                  publishedAt: String(a.published_at),
                  fact: (a.fact as string | null) ?? null,
                  context: (a.context as string | null) ?? null,
                  impact: (a.impact as string | null) ?? null,
                },
              ]
            : [];
        }),
    }));
}

function client(url: string, key: string) {
  return createClient(url, key, { auth: { persistSession: false } });
}

function toSummaryArticle(a: (typeof mock.articles)[number], number: number): SummaryArticle {
  return { number, id: a.id, title: a.title, publisher: a.publisher, publishedAt: a.publishedAt, fact: a.fact, context: a.context, impact: a.impact };
}

/** RAG 재료: JSON 배열, JSONL, CSV(첫 줄 머리글) 를 받는다. 칸 이름이 조금 달라도 맞춘다 */
function loadSource(path: string): SourceDoc[] {
  const raw = readFileSync(path, "utf8").replace(/^﻿/, "");
  let rows: Record<string, unknown>[];
  if (path.endsWith(".jsonl")) rows = raw.split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l));
  else if (path.endsWith(".json")) rows = JSON.parse(raw);
  else if (path.endsWith(".csv")) rows = parseCsv(raw);
  else fail("--source 는 .json, .jsonl, .csv 중 하나여야 해요.");
  const pick = (r: Record<string, unknown>, names: string[]) => {
    for (const n of names) if (r[n] != null && String(r[n]).trim()) return String(r[n]);
    return "";
  };
  const docs = rows
    .map((r) => ({
      id: pick(r, ["id", "article_id", "articleId", "key", "article_key"]),
      title: pick(r, ["title", "headline", "제목"]),
      publisher: pick(r, ["publisher", "media", "press", "매체"]),
      publishedAt: pick(r, ["published_at", "publishedAt", "date", "발행일"]).slice(0, 10),
      body: pick(r, ["body", "content", "text", "본문"]),
    }))
    .filter((d) => d.id && d.body);
  console.log(`RAG 재료: 본문이 있는 기사 ${docs.length}건 (${path})`);
  return docs;
}

function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell || row.length) rows.push([...row, cell]);
  const [head, ...body] = rows.filter((r) => r.some((c) => c.trim()));
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), r[i] ?? ""])));
}

const csvCell = (v: unknown) => `"${String(v ?? "").replaceAll('"', '""')}"`;

// ───────── 실행 ─────────
async function main() {
  const events = (await loadEvents()).filter((e) => !ONLY_EVENT || e.id === ONLY_EVENT);
  if (ONLY_EVENT && events.length === 0) fail(`사건 ${ONLY_EVENT} 을(를) 찾을 수 없어요.`);
  const docs = SOURCE ? loadSource(SOURCE) : [];
  const targets = events.filter((e) => OVERWRITE || !e.hasClaims);
  console.log(
    `${WRITE ? "저장" : "미리보기"} 모드 · 사건 ${events.length}개 중 ${targets.length}개 처리` +
      (targets.length < events.length ? ` (이미 요약이 있는 ${events.length - targets.length}개는 건너뜀, --overwrite 로 다시 만들 수 있음)` : ""),
  );

  const review: string[] = [["event_id", "event_title", "section", "label", "text", "sources", "rag_excerpts", "result"].map(csvCell).join(",")];
  const saved: { eventId: string; claims: Claim[] }[] = [];
  let ok = 0;
  let failed = 0;

  for (const e of targets) {
    if (e.articles.length === 0) {
      console.log(`- ${e.id}: 근거 기사가 없어 건너뜀`);
      review.push([e.id, e.title, "", "", "", "", 0, "근거 기사 없음"].map(csvCell).join(","));
      continue;
    }
    // RAG: 사건 제목 + 근거 기사 제목으로 본문 문단을 찾는다
    const numberById = new Map(e.articles.map((a) => [a.id, a.number]));
    const excerpts: PromptExcerpt[] = docs.length
      ? selectExcerpts(docs, {
          query: [e.title, ...e.articles.map((a) => a.title)].join(" "),
          linkedIds: e.articles.map((a) => a.id),
          eventDate: e.occurredAt,
        }).map((x) => ({ number: numberById.get(x.docId) ?? null, title: x.title, text: x.text }))
      : [];
    try {
      const raw = await generateSummaryJson(buildSummaryPrompt(e.title, e.articles, excerpts), {
        apiKey: GEMINI_KEY!,
        model: process.env.GEMINI_MODEL || undefined,
        apiBase: process.env.GEMINI_API_BASE || undefined,
        timeoutMs: 120_000, // 미리 만드는 작업이라 넉넉히
        log: (m) => console.log(`  (${m})`),
      });
      const claims = parseSummary(raw, e.articles);
      if (!claims) throw new Error("응답 형식이 맞지 않음");
      ok++;
      saved.push({ eventId: e.id, claims });
      for (const c of claims) {
        const nums = c.sourceArticleIds.map((id) => numberById.get(id)).join(" ");
        review.push([e.id, e.title, c.section, c.label, c.text, nums, excerpts.length, "성공"].map(csvCell).join(","));
      }
      console.log(`- ${e.id}: 성공 (본문 발췌 ${excerpts.length}개 사용)`);
    } catch (error) {
      failed++;
      review.push([e.id, e.title, "", "", "", "", excerpts.length, `실패: ${(error as Error).message}`].map(csvCell).join(","));
      console.log(`- ${e.id}: 실패 (${(error as Error).message})`);
    }
  }

  mkdirSync("data/review", { recursive: true });
  const file = `data/review/summaries-${new Date().toISOString().slice(0, 19).replaceAll(":", "")}.csv`;
  writeFileSync(file, "﻿" + review.join("\n"), "utf8");
  console.log(`\n확인용 파일: ${file} (성공 ${ok}, 실패 ${failed})`);

  if (!WRITE) {
    console.log("미리보기라 Supabase 에는 저장하지 않았어요. 확인한 뒤 --write 로 저장하세요.");
    return;
  }
  const db = client(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
  for (const { eventId, claims } of saved) {
    const { error: delError } = await db.from("claims").delete().eq("event_id", eventId);
    if (delError) fail(`${eventId} 기존 요약 지우기 실패: ${delError.message}`);
    const { error } = await db.from("claims").insert(
      claims.map((c, position) => ({
        event_id: eventId,
        position,
        section: c.section,
        text: c.text,
        label: c.label,
        source_article_ids: c.sourceArticleIds,
        ai_summary: true,
        reviewed: false,
      })),
    );
    if (error) fail(`${eventId} 저장 실패: ${error.message}`);
  }
  console.log(`Supabase claims 에 ${saved.length}개 사건의 요약을 저장했어요. 화면에는 'AI 요약 · 검토 전'으로 나와요.`);
}

main().catch((error: Error) => fail(`실패: ${error.message}`));
