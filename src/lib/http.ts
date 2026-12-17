/** 내부 API 공통 응답 */
export function notFound(what: string) {
  return Response.json({ error: "not_found", message: `${what}을(를) 찾을 수 없어요.` }, { status: 404 });
}

export function badRequest(message: string) {
  return Response.json({ error: "bad_request", message }, { status: 400 });
}

/** YYYY-MM 형식만 받는다. 비어 있으면 null */
export function monthParam(value: string | null): string | null | undefined {
  if (!value) return null;
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(value) ? value : undefined;
}

/**
 * ?from= 으로 받은 되돌아갈 주소. 이 앱 안의 경로만 허용한다 (외부 주소로 보내지 않음).
 * 문자열 검사만으로는 제어문자(탭·줄바꿈)·역슬래시 우회를 막기 어려워,
 * 브라우저와 같은 규칙으로 URL 을 해석한 뒤 출처가 그대로인지 확인한다.
 */
export function safeReturnPath(value: string | string[] | undefined): string | null {
  const v = Array.isArray(value) ? value[0] : value;
  if (!v || v.length > 300 || !v.startsWith("/")) return null;
  // 공백·제어문자·역슬래시가 섞이면 거부 (브라우저가 지우거나 / 로 바꿔 //외부 가 될 수 있음)
  if ([...v].some((c) => c.charCodeAt(0) <= 0x20 || c.charCodeAt(0) === 0x7f || c === "\\")) return null;
  const base = "https://trandig.invalid";
  let url: URL;
  try {
    url = new URL(v, base);
  } catch {
    return null;
  }
  if (url.origin !== base) return null;
  // 경로 정리(../) 뒤에 // 로 시작하면 브라우저가 외부 주소로 읽으므로 거부
  if (url.pathname.startsWith("//")) return null;
  return `${url.pathname}${url.search}${url.hash}`;
}
