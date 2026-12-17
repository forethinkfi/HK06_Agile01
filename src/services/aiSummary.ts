import "server-only";
import { cacheLife } from "next/cache";
import { buildSummaryPrompt, parseSummary, pickBestModel, SUMMARY_SCHEMA, type SummaryArticle } from "@/lib/aiSummary";
import type { Claim } from "@/types/domain";
import type { EventDetail } from "./repository";

/**
 * 사건 화면에서 바로 만드는 Gemini 요약.
 * - 키(GEMINI_API_KEY)는 서버에서만 읽는다. 브라우저로 나가지 않는다.
 * - 입력은 서버가 가진 사건과 그 근거 기사뿐이다. 사용자가 보낸 문장은 넣지 않는다.
 * - 결과는 사건(+기사 목록)마다 하루 동안 저장해 다시 쓴다. 이용자가 많아도 호출은 사건마다 하루 한 번 정도.
 * - 실패·시간 초과·형식 오류면 null → 화면은 기존 요약을 보여준다. 실패는 저장하지 않아 다음에 다시 시도한다.
 */
const TIMEOUT_MS = 15_000;
const DEFAULT_MODEL = "gemini-2.5-flash";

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
  const raw = await callGemini(buildSummaryPrompt(title, articles));
  const claims = parseSummary(raw, articles);
  if (!claims) throw new Error("응답 형식이 맞지 않음");
  return claims;
}

/** 지금 쓰는 모델. 기본 모델이 없으면(404) 쓸 수 있는 flash 모델을 찾아 바꾼다 */
let resolvedModel: string | null = null;

async function callGemini(prompt: string): Promise<string> {
  const configured = process.env.GEMINI_MODEL || DEFAULT_MODEL;
  const model = resolvedModel ?? configured;
  const res = await generate(model, prompt);
  if (res.status === 404 && !process.env.GEMINI_MODEL) {
    // 모델 이름이 바뀌어 기본 모델이 사라진 경우: 목록에서 flash 모델을 골라 한 번 더 시도
    const fallback = await pickFlashModel();
    if (fallback && fallback !== model) {
      console.warn(`[ai-summary] 모델 ${model} 을(를) 찾을 수 없어 ${fallback} 로 바꿉니다`);
      resolvedModel = fallback;
      return readText(await generate(fallback, prompt));
    }
  }
  return readText(res);
}

function apiBase() {
  // GEMINI_API_BASE: 테스트용 가짜 서버 주소. 운영에서는 비워 둔다
  return process.env.GEMINI_API_BASE || "https://generativelanguage.googleapis.com";
}

function headers() {
  return { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! };
}

function generate(model: string, prompt: string) {
  const name = model.replace(/^models\//, "");
  return fetch(`${apiBase()}/v1beta/models/${encodeURIComponent(name)}:generateContent`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: SUMMARY_SCHEMA,
        temperature: 0.2,
      },
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
}

async function readText(res: Response): Promise<string> {
  if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  if (!text) throw new Error("빈 응답");
  return text;
}

/** generateContent 를 지원하는 flash 모델 중 가장 최신 이름 (lite·image·tts·preview 제외 우선) */
async function pickFlashModel(): Promise<string | null> {
  const res = await fetch(`${apiBase()}/v1beta/models?pageSize=200`, {
    headers: headers(),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { models?: { name: string; supportedGenerationMethods?: string[] }[] };
  const names = (data.models ?? [])
    .filter((m) => m.supportedGenerationMethods?.includes("generateContent"))
    .map((m) => m.name.replace(/^models\//, ""))
    .filter((n) => n.includes("flash") && !/image|tts|audio|live|embedding/.test(n));
  return pickBestModel(names);
}
