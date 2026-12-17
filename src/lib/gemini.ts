/**
 * Gemini REST 호출 (프레임워크 없이 동작: 앱 서버와 node 스크립트가 함께 쓴다).
 * - 기본 모델이 없으면(404) 모델 목록에서 정식 flash 모델을 골라 다시 시도 (GEMINI_MODEL 을 지정하면 그 모델만)
 * - 생각(thinking) 양을 낮춰 요청, 모델이 그 설정을 거부하면(400) 빼고 다시
 * - 서버가 바쁘면(503·429) 잠깐 쉬고 한 번 더
 * 키 값은 어디에도 출력하지 않는다.
 */
import { pickBestModel, SUMMARY_SCHEMA } from "./aiSummary.ts";

export interface GeminiOptions {
  apiKey: string;
  /** 비우면 기본 모델(없으면 자동 선택) */
  model?: string;
  /** 테스트용 가짜 서버 주소 */
  apiBase?: string;
  timeoutMs: number;
  log?: (message: string) => void;
}

const DEFAULT_MODEL = "gemini-2.5-flash";

/** 같은 프로세스 안에서 한 번 알아낸 것은 다시 쓴다 */
let resolvedModel: string | null = null;
let thinkingSupported = true;

export async function generateSummaryJson(prompt: string, opts: GeminiOptions): Promise<string> {
  const log = opts.log ?? (() => {});
  let model = resolvedModel ?? opts.model ?? DEFAULT_MODEL;
  let res = await generateWithFallbacks(model, prompt, opts, log);
  if (res.status === 404 && !opts.model) {
    const fallback = await pickFlashModel(opts);
    if (fallback && fallback !== model) {
      log(`모델 ${model} 을(를) 찾을 수 없어 ${fallback} 로 바꿉니다`);
      resolvedModel = fallback;
      model = fallback;
      res = await generateWithFallbacks(model, prompt, opts, log);
    }
  }
  return readText(res);
}

async function generateWithFallbacks(
  model: string,
  prompt: string,
  opts: GeminiOptions,
  log: (m: string) => void,
): Promise<Response> {
  let res = await generate(model, prompt, thinkingSupported, opts);
  if (res.status === 400 && thinkingSupported) {
    thinkingSupported = false;
    log(`${model} 이(가) 생각 설정을 받지 않아 빼고 다시 보냅니다`);
    res = await generate(model, prompt, false, opts);
  }
  if (res.status === 503 || res.status === 429) {
    await new Promise((r) => setTimeout(r, 2000));
    res = await generate(model, prompt, thinkingSupported, opts);
  }
  return res;
}

function base(opts: GeminiOptions) {
  return opts.apiBase || "https://generativelanguage.googleapis.com";
}

function headers(opts: GeminiOptions) {
  return { "content-type": "application/json", "x-goog-api-key": opts.apiKey };
}

function generate(model: string, prompt: string, lowThinking: boolean, opts: GeminiOptions) {
  const name = model.replace(/^models\//, "");
  return fetch(`${base(opts)}/v1beta/models/${encodeURIComponent(name)}:generateContent`, {
    method: "POST",
    headers: headers(opts),
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: SUMMARY_SCHEMA,
        temperature: 0.2,
        ...(lowThinking ? { thinkingConfig: { thinkingLevel: "LOW" } } : {}),
      },
    }),
    signal: AbortSignal.timeout(opts.timeoutMs),
  });
}

async function readText(res: Response): Promise<string> {
  if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
  };
  const text =
    data.candidates?.[0]?.content?.parts?.filter((p) => !p.thought).map((p) => p.text ?? "").join("") ?? "";
  if (!text) throw new Error("빈 응답");
  return text;
}

/** generateContent 를 지원하는 flash 모델 중에서 고른다 (image·tts 등 제외) */
async function pickFlashModel(opts: GeminiOptions): Promise<string | null> {
  const res = await fetch(`${base(opts)}/v1beta/models?pageSize=200`, {
    headers: headers(opts),
    signal: AbortSignal.timeout(opts.timeoutMs),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { models?: { name: string; supportedGenerationMethods?: string[] }[] };
  const names = (data.models ?? [])
    .filter((m) => m.supportedGenerationMethods?.includes("generateContent"))
    .map((m) => m.name.replace(/^models\//, ""))
    .filter((n) => n.includes("flash") && !/image|tts|audio|live|embedding/.test(n));
  return pickBestModel(names);
}
