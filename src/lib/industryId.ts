/**
 * 예전 산업 id → 지금 id. 기기에 저장된 관심 산업을 읽을 때 쓴다. 순수 함수.
 * null = 더 다루지 않는 산업(반도체)이라 뺀다.
 */
const RENAMED: Record<string, string | null> = {
  semiconductor: null,
  autonomous: "auto",
  "physical-ai": "ai",
  jobs: "ai",
  gemini: "ai",
  "ai-use": "ai",
  "ai-policy": "ai",
};

export function currentIndustryId(id: string): string | null {
  return Object.hasOwn(RENAMED, id) ? RENAMED[id] : id;
}

/** 저장된 구독 목록을 지금 id 로 바꾸고 겹치면 처음 것만 남긴다 */
export function currentSubscriptions<T extends { industryId: string }>(subs: T[]): T[] {
  const seen = new Set<string>();
  return subs.flatMap((s) => {
    const industryId = currentIndustryId(s.industryId);
    if (!industryId || seen.has(industryId)) return [];
    seen.add(industryId);
    return [{ ...s, industryId }];
  });
}
