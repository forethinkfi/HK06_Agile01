import "server-only";
import { cacheLife } from "next/cache";
import { buildSummaryPrompt, parseSummary, type SummaryArticle } from "@/lib/aiSummary";
import { generateSummaryJson } from "@/lib/gemini";
import type { Claim } from "@/types/domain";
import type { EventDetail } from "./repository";

/**
 * 사건 화면에서 바로 만드는 Gemini 요약 (예비용).
 * 평소에는 scripts/ai-precompute.ts 가 미리 만들어 Supabase 에 저장한 요약을 보여주고,
 * 저장된 요약이 없는 사건에서만 이 함수를 부른다.
 * - 키(GEMINI_API_KEY)는 서버에서만 읽는다. 입력은 서버가 가진 사건과 근거 기사뿐이다.
 * - 결과는 사건마다 하루 동안 재사용, 실패는 저장하지 않는다.
 */
const TIMEOUT_MS = 45_000;

export function aiSummaryEnabled() {
  return Boolean(process.env.GEMINI_API_KEY);
}

export async function getAiSummary(detail: EventDetail): Promise<Claim[] | null> {
  if (!aiSummaryEnabled()) return null;
  const articles: SummaryArticle[] = detail.articles.map(({ number, article }) => ({
    number,
    id: article.id,
    title: article.title,
    publisher: article.publisher,
    publishedAt: article.publishedAt,
    fact: article.fact,
    context: article.context,
    impact: article.impact,
  }));
  if (articles.length === 0) return null;
  try {
    return await generateCached(detail.event.id, detail.event.title, articles);
  } catch (error) {
    // 키 값은 남기지 않는다. 원인 종류만 남긴다.
    console.error(`[ai-summary] ${detail.event.id} 요약 실패:`, (error as Error).message);
    return null;
  }
}

async function generateCached(eventId: string, title: string, articles: SummaryArticle[]): Promise<Claim[]> {
  "use cache";
  cacheLife("days");
  void eventId; // 캐시 키에 사건 id 를 포함시키기 위한 인자
  const raw = await generateSummaryJson(buildSummaryPrompt(title, articles), {
    apiKey: process.env.GEMINI_API_KEY!,
    model: process.env.GEMINI_MODEL || undefined,
    apiBase: process.env.GEMINI_API_BASE || undefined,
    timeoutMs: TIMEOUT_MS,
    log: (m) => console.warn(`[ai-summary] ${m}`),
  });
  const claims = parseSummary(raw, articles);
  if (!claims) throw new Error("응답 형식이 맞지 않음");
  return claims;
}
