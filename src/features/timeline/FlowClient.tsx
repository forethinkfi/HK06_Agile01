"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ChevronDown, ChevronRight } from "lucide-react";
import { ScrapButton } from "@/components/ui/ScrapButton";
import { cn } from "@/lib/utils";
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

/** 사건 카드. 마지막으로 연 사건은 "방금 본 사건"으로 표시한다 (색 + 글자) */
export function EventCard({
  event,
  monthText,
  basisDate,
}: {
  event: TimelineEventItem;
  monthText: string;
  basisDate: string | null;
}) {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const pos = useFlowPosition();
  const selected = pos?.selectedEventId === event.id && pos.path === currentPath(pathname, search);

  return (
    <div
      className={cn(
        "flex items-stretch bg-surface shadow-default",
        selected && "ring-2 ring-inset ring-link",
      )}
    >
      <Link
        href={`/events/${event.id}`}
        aria-current={selected ? "true" : undefined}
        onClick={() =>
          saveFlowPosition({ path: currentPath(pathname, search), scrollY: window.scrollY, selectedEventId: event.id })
        }
        className="flex min-w-0 flex-1 flex-col gap-1 py-4 pl-4 active:opacity-70"
      >
        {selected && <span className="t-label-sm text-link">방금 본 사건</span>}
        <span className="t-label-lg">{event.title}</span>
        <span className="flex items-center t-label-md text-link">
          사건 흐름 · 기사 {event.articleCount}건 <ChevronRight aria-hidden size={16} />
        </span>
      </Link>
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
    <Link
      href={`/events/${lead.id}/related?from=${encodeURIComponent(here)}`}
      aria-current={selected ? "true" : undefined}
      onClick={() => saveFlowPosition({ path: here, scrollY: window.scrollY, selectedEventId: lead.id })}
      className={cn(
        "flex flex-col gap-1 bg-surface p-4 shadow-default active:opacity-70",
        selected && "ring-2 ring-inset ring-link",
      )}
    >
      {selected && <span className="t-label-sm text-link">방금 본 흐름</span>}
      <span className="t-label-sm text-ink-2">연관 사건 {events.length}건 묶음</span>
      <span className="t-label-lg">{title}</span>
      <ul className="mt-1 flex flex-col gap-0.5">
        {events.map((e) => (
          <li key={e.id} className="t-body-sm text-ink-2 before:mr-1 before:content-['·']">
            {e.title}
          </li>
        ))}
      </ul>
      <span className="mt-1 flex items-center t-label-md text-link">
        연관 기사 {articleCount}건 보기 <ChevronRight aria-hidden size={16} />
      </span>
    </Link>
  );
}

/** 한 달에 3개를 넘는 사건은 "더 보기"로 펼친다 */
export function MoreEvents({ count, children }: { count: number; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  if (open) return <>{children}</>;
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      aria-expanded={false}
      className="flex h-12 items-center justify-center gap-1 rounded-md bg-surface t-label-md text-ink-2 active:bg-neutral-200"
    >
      더 보기 ({count}건) <ChevronDown aria-hidden size={16} />
    </button>
  );
}
