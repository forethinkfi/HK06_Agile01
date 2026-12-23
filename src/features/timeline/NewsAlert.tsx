"use client";

import { useState } from "react";
import Link from "next/link";
import { Bot } from "lucide-react";
import { useDragScroll } from "@/components/ui/useDragScroll";
import { Chevron } from "@/components/wf";
import { briefingHref } from "@/lib/briefing";

export interface NewsAlertItem {
  id: string;
  title: string;
  publisher: string;
  /** '오늘'·'2일 전' 또는 날짜 */
  age: string;
}

/**
 * 관심 산업의 최신 뉴스 알림: 매체·시점·헤드라인 한 줄만 있는 작은 카드.
 * 옆으로 넘기고, 제목 줄을 눌러 접는다. 카드를 누르면 브리핑의 그 기사로 간다(첫 기사는 화면 맨 위부터).
 */
export function NewsAlert({ industryId, items }: { industryId: string; items: NewsAlertItem[] }) {
  const [open, setOpen] = useState(true);
  const drag = useDragScroll<HTMLUListElement>();
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="news-alert-title" className="mt-6">
      <h2 id="news-alert-title">
        <button
          type="button"
          aria-expanded={open}
          aria-controls="news-alert"
          onClick={() => setOpen((v) => !v)}
          className="flex h-11 w-full items-center gap-1.5 t-item active:text-action-pressed"
        >
          <Bot aria-hidden size={18} className="text-link" />
          <span className="flex-1 text-left">
            <span className="text-link">{items.length}개</span>의 뉴스 요약
          </span>
          <Chevron up={open} />
        </button>
      </h2>
      <ul
        id="news-alert"
        hidden={!open}
        {...drag}
        className="-mx-5 flex snap-x snap-mandatory scroll-px-5 gap-2 overflow-x-auto px-5 pb-1 select-none [scrollbar-width:none] [&[hidden]]:hidden [&::-webkit-scrollbar]:hidden"
      >
        {items.map((a, i) => (
          <li key={a.id} className={items.length > 1 ? "w-[264px] shrink-0 snap-start" : "w-full"}>
            <Link
              href={briefingHref(industryId, i > 0 ? a.id : undefined)}
              className="flex flex-col gap-1 rounded-md bg-inverse px-3 py-2.5 text-white focus-visible:-outline-offset-4! focus-visible:outline-white! active:bg-action-pressed"
            >
              <span className="flex items-center justify-between gap-2 t-tiny">
                <span className="truncate">{a.publisher}</span>
                <span className="shrink-0">{a.age}</span>
              </span>
              <span className="truncate t-text font-bold">{a.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
