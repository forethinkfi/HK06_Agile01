"use client";

import { useEffect, type ComponentProps } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  consumeSelection,
  discardStaleSelection,
  recordSelection,
  track,
  trackScreen,
  type ScreenType,
  type Selection,
} from "@/lib/analytics";

/** 화면 조회(page_view). 화면마다 한 번 둔다 */
export function ScreenView({
  type,
  industryId,
  flowYear,
}: {
  type: ScreenType;
  industryId?: string | null;
  flowYear?: string;
}) {
  useEffect(() => {
    trackScreen({ screen_type: type, industry_id: industryId ?? undefined, flow_year: flowYear });
  }, [type, industryId, flowYear]);
  return null;
}

/** 경로가 바뀔 때 대상이 아닌 선택 기록을 버린다 (루트 레이아웃에 한 번) */
export function SelectionGuard() {
  const pathname = usePathname();
  useEffect(() => {
    discardStaleSelection(pathname);
  }, [pathname]);
  return null;
}

/** 누르면 일회성 선택 기록을 남기는 링크 */
export function TrackedLink({ select, onClick, ...props }: ComponentProps<typeof Link> & { select: Selection }) {
  return (
    <Link
      {...props}
      onClick={(e) => {
        recordSelection(select);
        onClick?.(e);
      }}
    />
  );
}

/** 사건 상세가 표시될 때: 선택 기록이 이 사건이면 flow_event_open 을 한 번 보낸다 */
export function EventOpenTracker({
  eventId,
  industryId,
  eventMonth,
  evidenceCount,
}: {
  eventId: string;
  industryId: string;
  eventMonth: string;
  evidenceCount: number;
}) {
  useEffect(() => {
    const s = consumeSelection("event", eventId);
    if (!s) return;
    track("flow_event_open", {
      industry_id: industryId,
      flow_year: s.flowYear,
      news_event_id: eventId,
      event_month: eventMonth,
      origin: s.origin,
      list_position: s.origin === "monthly_list" ? s.listPosition : undefined,
      evidence_count: evidenceCount,
    });
  }, [eventId, industryId, eventMonth, evidenceCount]);
  return null;
}

/** 기사 상세가 표시될 때: 사건에서 고른 근거 기사이고, 그 사건과 실제로 연결된 기사면 한 번 보낸다 */
export function ArticleOpenTracker({ articleId, linkedEventIds }: { articleId: string; linkedEventIds: string[] }) {
  useEffect(() => {
    const s = consumeSelection("article", articleId);
    if (!s || !linkedEventIds.includes(s.eventId)) return;
    track("evidence_article_open", { news_event_id: s.eventId, article_id: articleId, origin: s.origin });
  }, [articleId, linkedEventIds]);
  return null;
}
