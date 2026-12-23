/** 최신 뉴스 알림(홈 맨 위)과 브리핑 화면이 함께 쓰는 계산 */
import { shortDate } from "./home.ts";

/** 알림·브리핑에 담는 최신 기사 수 */
export const BRIEFING_SIZE = 3;

/** 발행일부터 오늘까지 지난 날 수. 둘 다 YYYY-MM-DD */
export function daysSince(date: string, today: string): number {
  return Math.round((Date.parse(today) - Date.parse(date)) / 86_400_000);
}

/** 며칠 전 기사인지. 일주일이 넘었거나 날짜를 계산할 수 없으면 날짜로 */
export function newsAge(date: string, today: string): string {
  const d = date.length > 7 ? daysSince(date, today) : NaN;
  if (d === 0) return "오늘";
  if (d === 1) return "어제";
  if (d > 1 && d <= 7) return `${d}일 전`;
  return shortDate(date);
}

/** 브리핑용 한 문장: 요약의 첫 문장만. 3.5% 같은 소수점에서는 끊지 않는다 */
export function firstSentence(text: string): string {
  return text.trim().match(/^[\s\S]*?[.!?](?=\s|$)/)?.[0] ?? text.trim();
}

export function briefingHref(industryId: string, articleId?: string): string {
  return `/briefing?industry=${encodeURIComponent(industryId)}${articleId ? `#news-${encodeURIComponent(articleId)}` : ""}`;
}
