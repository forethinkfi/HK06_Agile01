"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

/** 사건 상세의 탭 2개: 사건 전체 흐름 / 월별 기사와 연결 근거 */
export function EventTabs({
  initial,
  monthText,
  flow,
  month,
}: {
  initial: "flow" | "month";
  monthText: string;
  flow: ReactNode;
  month: ReactNode;
}) {
  const [tab, setTab] = useState(initial);
  const tabs = [
    { id: "flow" as const, label: "사건 전체 흐름" },
    { id: "month" as const, label: `${monthText} 기사·근거` },
  ];
  return (
    <>
      <div role="tablist" aria-label="사건 보기 방식" className="sticky top-[78px] z-10 grid grid-cols-2 bg-paper px-5">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            onClick={() => setTab(t.id)}
            className={cn(
              /* v1.7 탭: 레이블 heading/section, 밑줄 4px(action/selected), 레이블과 밑줄 사이 8px */
              "h-12 border-b-4 pt-2 pb-2 t-heading-section",
              tab === t.id ? "border-action text-ink" : "border-transparent text-ink-3",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="panel-flow" aria-labelledby="tab-flow" hidden={tab !== "flow"}>
        {flow}
      </div>
      <div role="tabpanel" id="panel-month" aria-labelledby="tab-month" hidden={tab !== "month"}>
        {month}
      </div>
    </>
  );
}

/** 타임라인 단계의 "n건 ›"을 누르면 그 단계의 기사가 펼쳐진다 */
export function StepArticles({ count, children }: { count: number; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex h-12 shrink-0 items-center gap-0.5 px-2 t-label-md text-link"
      >
        {count}건 {open ? <ChevronUp aria-hidden size={16} /> : <ChevronDown aria-hidden size={16} />}
        <span className="sr-only">{open ? "기사 접기" : "기사 펼치기"}</span>
      </button>
      {open && <div className="col-span-full">{children}</div>}
    </>
  );
}
