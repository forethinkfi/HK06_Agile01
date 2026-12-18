"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { TrackedLink } from "@/components/analytics/Analytics";
import { track } from "@/lib/analytics";
import { usePathname, useSearchParams } from "next/navigation";
import { Check, ChevronDown } from "lucide-react";
import { ScrapButton } from "@/components/ui/ScrapButton";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/flow";
import { readFlowPosition, saveFlowPosition, useFlowPosition } from "@/store/flowPosition";
import type { TimelineEventItem } from "@/types/domain";

function currentPath(pathname: string, search: string) {
  return search ? `${pathname}?${search}` : pathname;
}

/** 돌아왔을 때 스크롤 위치를 되살린다 */
export function ScrollRestorer() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  useEffect(() => {
    const pos = readFlowPosition();
    if (pos.path === currentPath(pathname, search) && pos.scrollY > 0) {
      window.scrollTo({ top: pos.scrollY });
    }
  }, [pathname, search]);
  return null;
}

/** 사건 날짜 표기. 발생일을 모르면 보도일 기준임을 밝힌다 */
function eventDateText(e: TimelineEventItem) {
  if (e.datePrecision === "unknown") return `보도 ${formatDate(e.reportedAt)}`;
  if (e.datePrecision === "month") return formatDate(e.occurredAt.slice(0, 7));
  return formatDate(e.occurredAt);
}

/**
 * 월별 타임라인 한 줄 (v1.7 §04·§07): 왼쪽 12×12 표식 + 2px 연결선(표식과 4px 간격), 오른쪽 16px 뒤 사건 카드.
 * 선택한 사건은 표식에 체크를 더한다. 마지막 줄은 연결선이 없다.
 */
function TimelineRow({ selected, children }: { selected: boolean; children: ReactNode }) {
  return (
    <li className="group relative flex gap-4">
      <span aria-hidden className="relative flex w-3 shrink-0 justify-center pt-3">
        <span className={cn("flex size-3 items-center justify-center", selected ? "bg-link" : "bg-ink")}>
          {selected && <Check size={10} strokeWidth={3} className="text-white" />}
        </span>
        <span className="absolute top-7 -bottom-2 left-[5px] w-0.5 bg-neutral-300 group-last:hidden" />
      </span>
      <div className="min-w-0 flex-1">{children}</div>
    </li>
  );
}

/** 사건 카드 (v1.7 기본 사건 카드): 종이색 배경, 반경 8, 안쪽 12. 위에 날짜·코발트 기사 수, 아래에 제목 14/500 */
/** 마지막으로 연 사건은 "선택한 사건"(노란 배경 + 체크 표식 + 글자)으로 표시한다 */
export function EventCard({
  event,
  monthText,
  basisDate,
  position,
  flowYear,
}: {
  event: TimelineEventItem;
  monthText: string;
  basisDate: string | null;
  /** 측정: 그달 목록 안의 카드 순번 (1부터, 묶음 카드 포함) */
  position: number;
  /** 측정: 지금 보고 있는 기간의 연도 (하나만 골랐을 때만, 아니면 all) */
  flowYear: string;
}) {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const pos = useFlowPosition();
  const selected = pos?.selectedEventId === event.id && pos.path === currentPath(pathname, search);

  return (
    <TimelineRow selected={selected}>
      <div className={cn("flex items-stretch rounded-md", selected ? "bg-highlight" : "bg-paper")}>
        <TrackedLink
          href={`/events/${event.id}`}
          select={{ kind: "event", id: event.id, origin: "monthly_list", listPosition: position, flowYear }}
          aria-current={selected ? "true" : undefined}
          onClick={() =>
            saveFlowPosition({ path: currentPath(pathname, search), scrollY: window.scrollY, selectedEventId: event.id })
          }
          className="flex min-w-0 flex-1 flex-col gap-1 py-3 pl-3 active:opacity-70"
        >
          <span className="flex items-center justify-between gap-2 t-meta">
            <span className="text-ink-3">
              {selected && <span className="mr-1 t-label-sm text-ink">선택한 사건 ·</span>}
              {eventDateText(event)}
            </span>
            <span className="shrink-0 text-link">기사 {event.articleCount}건</span>
          </span>
          <span className="t-label-md text-ink">{event.title}</span>
        </TrackedLink>
        <ScrapButton
          className="self-center"
          content={{
            kind: "event",
            key: `event:${event.id}`,
            title: event.title,
            body: null,
            meta: monthText,
            eventId: event.id,
            articleId: null,
            url: null,
            basisDate,
            aiSummary: false,
            sources: [],
          }}
        />
      </div>
    </TimelineRow>
  );
}

/**
 * 같은 흐름의 사건 묶음 카드. 누르면 그 흐름의 연관 기사 화면으로 간다.
 * 돌아올 때 이 월별 화면(고른 기간 포함)으로 오도록 from 을 붙인다.
 */
export function FlowCard({
  title,
  events,
  articleCount,
}: {
  title: string;
  events: TimelineEventItem[];
  articleCount: number;
}) {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const here = currentPath(pathname, search);
  const lead = events[0];
  const pos = useFlowPosition();
  const selected = pos?.path === here && events.some((e) => e.id === pos.selectedEventId);

  return (
    <TimelineRow selected={selected}>
      <Link
        href={`/events/${lead.id}/related?from=${encodeURIComponent(here)}`}
        aria-current={selected ? "true" : undefined}
        onClick={() => saveFlowPosition({ path: here, scrollY: window.scrollY, selectedEventId: lead.id })}
        className={cn("flex flex-col gap-1 rounded-md p-3 active:opacity-70", selected ? "bg-highlight" : "bg-paper")}
      >
        <span className="flex items-center justify-between gap-2 t-meta">
          <span className="text-ink-3">
            {selected && <span className="mr-1 t-label-sm text-ink">선택한 흐름 ·</span>}
            연관 사건 {events.length}건 묶음
          </span>
          <span className="shrink-0 text-link">기사 {articleCount}건</span>
        </span>
        <span className="t-label-md text-ink">{title}</span>
        <ul className="flex flex-col gap-0.5">
          {events.map((e) => (
            <li key={e.id} className="t-body-sm text-ink-2 before:mr-1 before:content-['·']">
              {e.title}
            </li>
          ))}
        </ul>
      </Link>
    </TimelineRow>
  );
}

/** 한 달에 3개를 넘는 사건은 "더 보기"로 펼친다 */
export function MoreEvents({
  count,
  individualCount,
  industryId,
  flowYear,
  eventMonth,
  children,
}: {
  /** 숨은 카드 수 */
  count: number;
  /** 그중 개별 사건 카드 수 (묶음 카드 제외) */
  individualCount: number;
  industryId: string;
  flowYear: string;
  eventMonth: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {open && children}
      <li className="pl-7">
      <button
        type="button"
        onClick={() => {
          // 측정: 펼칠 때만 보낸다 (접기는 보내지 않음)
          if (!open)
            track("month_events_expand", {
              industry_id: industryId,
              flow_year: flowYear,
              event_month: eventMonth,
              hidden_count: count,
              hidden_individual_count: individualCount,
            });
          setOpen((expanded) => !expanded);
        }}
        aria-expanded={open}
        className="flex h-11 w-full items-center justify-center gap-1 rounded-md bg-paper t-label-md text-ink-2 active:bg-neutral-200"
      >
        {open ? "접기" : `더 보기 (${count}건)`}
        <ChevronDown aria-hidden size={16} className={open ? "rotate-180" : undefined} />
      </button>
      </li>
    </>
  );
}
