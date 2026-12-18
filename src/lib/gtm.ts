import "server-only";

/**
 * GTM 컨테이너 ID (예: GTM-ABC1234). 서버 환경 변수 GTM_ID 에서만 읽는다 (NEXT_PUBLIC_ 아님).
 * 비어 있거나 형식이 다르면 GTM 을 싣지 않는다 → 측정이 꺼진 상태.
 * 공개되는 값이지만 키처럼 .env.local 과 Render 환경 변수에만 둔다.
 */
export function gtmId(): string | null {
  const v = process.env.GTM_ID?.trim();
  return v && /^GTM-[A-Z0-9]+$/.test(v) ? v : null;
}
