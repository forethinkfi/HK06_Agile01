import type { TimelineStepView } from "@/features/event/EventClient";
import type { EventDetail } from "@/services/repository";
import type { TimelineStepKind } from "@/types/domain";
import { shortMonth } from "@/lib/flow";
import { shortDate } from "@/lib/home";

/** 와이어프레임 v2 단계 이름 */
export const STEP_LABEL: Record<TimelineStepKind, string> = { start: "발단", selected: "이 사건", change: "전개", now: "현재" };

/** 단계 날짜: 일까지 있으면 MM.DD, 달까지면 YY.MM */
function stepDate(period: string) {
  return period.length > 7 ? shortDate(period) : shortMonth(period);
}

/** 사건 상세(10) 타임라인과 보관함 저장 사건 카드가 함께 쓰는 단계 목록 */
export function timelineSteps(detail: EventDetail): TimelineStepView[] {
  const { event, articles } = detail;
  const articleById = new Map(articles.map((a) => [a.article.id, a]));
  return event.timeline.map((s, i) => {
    const nums = [...new Set(s.articleIds)].flatMap((aid) => articleById.get(aid)?.number ?? []);
    // 기사 한 건으로 된 단계는 기사 제목을 큰 줄로, 단계 설명을 아래 줄로 (10)
    const headline = nums.length === 1 ? (articles.find((a) => a.number === nums[0])?.article.title ?? null) : null;
    return {
      label: STEP_LABEL[s.kind],
      date: stepDate(s.period),
      headline,
      text: s.text,
      articleCount: nums.length,
      href: `/events/${event.id}/related?step=${i}`,
      current: s.kind === "now",
    };
  });
}
