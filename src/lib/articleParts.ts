/** 기사 스크랩에 저장하는 사실·맥락·영향 (오너 요청 2026-12-26: 요약 한 줄이 아니라 세 갈래 그대로) */
export interface ScrapPart {
  label: string;
  text: string;
}

const PARTS = [
  { key: "fact", label: "사실" },
  { key: "context", label: "맥락" },
  { key: "impact", label: "영향" },
] as const;

export function articleParts(a: { fact: string | null; context: string | null; impact: string | null }): ScrapPart[] {
  return PARTS.flatMap((p) => (a[p.key] ? [{ label: p.label, text: a[p.key] as string }] : []));
}
