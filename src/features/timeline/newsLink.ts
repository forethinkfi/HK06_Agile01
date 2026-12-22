import type { Selection } from "@/lib/analytics";

/** 월별 주요 뉴스 한 줄을 누르면 18 기사 상세로, 연결된 기사가 없으면 사건 상세로 (홈 03·키워드 07 공통).
 * event 는 기사가 여러 사건의 근거일 때 '흐름에서 보기'가 누른 사건으로 돌아가게 한다 */
export function newsLink(
  e: { id: string; articleId: string | null },
  from: string,
  index: number,
  flowYear: string,
): { href: string; select: Selection } {
  return e.articleId
    ? {
        href: `/articles/${e.articleId}?from=${encodeURIComponent(from)}&event=${encodeURIComponent(e.id)}`,
        select: { kind: "article", id: e.articleId, origin: "monthly_list", eventId: e.id },
      }
    : {
        href: `/events/${e.id}`,
        select: { kind: "event", id: e.id, origin: "monthly_list", listPosition: index + 1, flowYear },
      };
}
