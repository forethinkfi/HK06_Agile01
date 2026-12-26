"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { useDragScroll } from "@/components/ui/useDragScroll";
import { briefingHref } from "@/lib/briefing";

export interface NewsAlertItem {
  id: string;
  title: string;
  publisher: string;
  /** '오늘'·'2일 전' 또는 날짜 */
  age: string;
}

/**
 * 놓친 소식 요약 (Figma 1826:21902): 흰 패널(안쪽 16·모서리 8) 안에
 * 첫 줄 '놓친 소식' heading/section 16 + 코발트 N 배지(22, 모서리 8·8·8·4) + 오른쪽 끝 코발트 chevron-right (v1.22),
 * 16px 아래 옆으로 넘기는 작은 카드(254×60, cobalt/100, 사이 16).
 * 카드는 매체·시점 12px, 헤드라인 15px 한 줄. 카드를 누르면 브리핑의 그 기사로(첫 기사는 화면 맨 위부터), 제목 줄은 브리핑 맨 위로.
 */
export function NewsAlert({ industryId, items }: { industryId: string; items: NewsAlertItem[] }) {
  const drag = useDragScroll<HTMLUListElement>();
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="news-alert-title" className="flex flex-col gap-4 overflow-clip rounded-md bg-card p-4">
      <h2 id="news-alert-title">
        <Link
          href={briefingHref(industryId)}
          className="touch-48 flex min-h-[26px] w-full items-center gap-3 t-heading-section text-ink active:text-action-pressed"
        >
          <span className="flex flex-1 items-center gap-2">
            놓친 소식
            <span className="flex h-[22px] min-w-[22px] items-center justify-center rounded-t-md rounded-br-md rounded-bl-sm bg-link px-px t-caption text-white">
              {items.length}
              <span className="sr-only">건</span>
            </span>
          </span>
          <ChevronRight aria-hidden size={24} strokeWidth={2} className="shrink-0 text-link" />
        </Link>
      </h2>
      <ul
        {...drag}
        className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 select-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {items.map((a, i) => (
          <li key={a.id} className={items.length > 1 ? "w-[254px] shrink-0 snap-start" : "w-full"}>
            <Link
              href={briefingHref(industryId, i > 0 ? a.id : undefined)}
              className="flex h-[60px] flex-col justify-center gap-2 rounded-md bg-link-soft px-3 text-ink active:bg-surface"
            >
              <span className="flex items-center justify-between gap-2 text-xs leading-[normal]">
                <span className="truncate font-medium">{a.publisher}</span>
                <span className="shrink-0 font-light">{a.age}</span>
              </span>
              <span className="truncate text-[15px] leading-[normal] font-bold">{a.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
