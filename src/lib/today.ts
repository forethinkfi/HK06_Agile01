/** 서버에서 쓰는 오늘 날짜 YYYY-MM-DD (한국 시간). 월 선택 범위·놓친 소식 기간 계산용 */
export function seoulToday(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}
