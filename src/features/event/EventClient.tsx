"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { ScrapButton } from "@/components/ui/ScrapButton";
import { darkButtonClass } from "@/components/wf";
import { readJSON, writeJSON } from "@/store/storage";
import { prefsArea, readSession } from "@/store/session";
import type { ScrapContent } from "@/store/library";

/**
 * 사건 상세 탭 2개 (와이어프레임 v2 10·11): 사건 전체 흐름 / n월 기사만 보기.
 * 반반 나눈 칸, 15px. 고른 탭은 굵게 + 3px 검은 밑줄. 방향키·Home·End 로 이동.
 */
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
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const tabs = [
    { id: "flow" as const, label: "사건 전체 흐름" },
    { id: "month" as const, label: `${monthText} 기사만 보기` },
  ];
  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const i = tabs.findIndex((t) => t.id === tab);
    let next = -1;
    if (e.key === "ArrowRight") next = (i + 1) % tabs.length;
    else if (e.key === "ArrowLeft") next = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    if (next < 0) return;
    e.preventDefault();
    select(tabs[next].id);
    refs.current[tabs[next].id]?.focus();
  }
  function select(id: "flow" | "month") {
    setTab(id);
    // 고른 탭을 주소에 남긴다: 기사를 보고 돌아오면 같은 탭
    const url = new URL(window.location.href);
    if (id === "month") url.searchParams.set("tab", "month");
    else url.searchParams.delete("tab");
    window.history.replaceState(null, "", url);
  }
  return (
    <>
      <div
        role="tablist"
        onKeyDown={onKeyDown}
        aria-label="사건 보기 방식"
        className="sticky top-16 z-10 mx-5 grid grid-cols-2 border-b border-line bg-paper"
      >
        {tabs.map((t) => {
          const on = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`tab-${t.id}`}
              ref={(el) => {
                refs.current[t.id] = el;
              }}
              aria-selected={on}
              tabIndex={on ? 0 : -1}
              aria-controls={`panel-${t.id}`}
              onClick={() => select(t.id)}
              className={cn(
                "relative h-[50px] text-[15px] leading-[22px] tracking-[-0.02em]",
                on ? "font-bold text-ink" : "text-ink-2",
              )}
            >
              {t.label}
              {on && <span aria-hidden className="absolute inset-x-0 -bottom-px h-[3px] bg-ink" />}
            </button>
          );
        })}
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

// ───────────── 09 AI 요약 (아래에서 올라오는 시트) ─────────────

const OPEN_EVENT = "trandig:open-summary";
const SEEN_KEY = "trandig.summarySeen";
const SEEN_MAX = 200;

function readSeen(): string[] {
  return readJSON(
    prefsArea(readSession()),
    SEEN_KEY,
    (v) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : null),
    [],
  );
}

/**
 * AI 요약 시트 (와이어프레임 v2 09): 사건을 처음 열 때만 저절로 열린다. 닫으면 타임라인(10).
 * 어두운 막(검정 48%) + 흰 시트(위 모서리 24, 손잡이 44×4). 'AI 요약 다시 보기'로 다시 연다.
 */
export function SummarySheet({ eventId, children }: { eventId: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const seen = readSeen();
    if (!seen.includes(eventId)) {
      writeJSON(prefsArea(readSession()), SEEN_KEY, [eventId, ...seen].slice(0, SEEN_MAX));
      // eslint-disable-next-line react-hooks/set-state-in-effect -- 기기 저장소는 하이드레이션 뒤에만 읽을 수 있다
      setOpen(true);
    }
    const show = () => setOpen(true);
    window.addEventListener(OPEN_EVENT, show);
    return () => window.removeEventListener(OPEN_EVENT, show);
  }, [eventId]);

  // 화면을 떠날 때(링크로 이동 등) 열린 채 사라지면 보이지 않는 모달이 남아 화면을 막는다. 떠나기 전에 닫는다
  // 정리 때 닫은 것은 사용자가 닫은 게 아니다 (개발 모드 이중 실행·화면 숨김에서 close 이벤트가 늦게 온다)
  const skipClose = useRef(false);
  useEffect(() => {
    const d = ref.current;
    return () => {
      if (d?.open) {
        skipClose.current = true;
        d.close();
      }
    };
  }, []);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={() => {
        if (skipClose.current) {
          skipClose.current = false;
          return;
        }
        setOpen(false);
      }}
      onClick={(e) => {
        if (e.target === ref.current) setOpen(false);
      }}
      aria-labelledby="summary-title"
      className="mx-auto mt-auto mb-0 max-h-[85dvh] w-full max-w-[393px] rounded-t-[24px] bg-paper p-0 text-ink backdrop:bg-black/48"
    >
      <div className="relative px-5 pt-3 pb-[calc(28px+env(safe-area-inset-bottom))]">
        <span aria-hidden className="mx-auto block h-1 w-11 rounded-[2px] bg-[#bcbcbc]" />
        <div className="mt-[19px] flex items-center justify-between">
          <h2 id="summary-title" className="t-lead">
            사건 AI 요약
          </h2>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="사건 AI 요약 닫기"
            className="touch-48 -mr-1 text-[26px] leading-[38px] active:opacity-60"
          >
            ×
          </button>
        </div>
        {children}
        <button type="button" onClick={() => setOpen(false)} className={cn(darkButtonClass, "mt-[34px]")}>
          요약 닫고 타임라인 보기
        </button>
      </div>
    </dialog>
  );
}

/** '↑ AI 요약 다시 보기' (10). 하단 탭 바 바로 위에 붙어 있다 */
export function ReopenSummaryButton() {
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))} className={darkButtonClass}>
      <span aria-hidden>↑&nbsp;&nbsp;&nbsp;</span>AI 요약 다시 보기
    </button>
  );
}

// ───────────── 10 사건 타임라인 ─────────────

export interface TimelineStepView {
  label: string;
  date: string;
  /** 큰 줄(기사 제목). 없으면 text 만 큰 줄로 */
  headline: string | null;
  text: string;
  articleCount: number;
  /** 이 단계의 근거 기사만 보는 12 관련 기사 주소 */
  href: string;
  current: boolean;
  scrap: ScrapContent;
}

/**
 * 사건 타임라인 (와이어프레임 v2 10): 왼쪽 2px 회색 세로선, 12px 점(현재 단계는 검정).
 * 단계마다 '날짜  단계' 19px 굵게, 오른쪽 '기사 n건 ›', 아래 17px 설명.
 * '단계 저장'을 누르면 단계마다 '저장' 버튼이 나온다.
 */
export function EventTimeline({ steps }: { steps: TimelineStepView[] }) {
  const [saving, setSaving] = useState(false);
  return (
    <section aria-labelledby="timeline-title" className="pt-[19px]">
      <div className="flex items-baseline justify-between">
        <h2 id="timeline-title" className="text-[23px] leading-[34px] font-bold tracking-[-0.02em]">
          사건 타임라인
        </h2>
        {steps.length > 0 && (
          <button
            type="button"
            aria-pressed={saving}
            onClick={() => setSaving((v) => !v)}
            className="touch-48 t-small font-bold text-ink-2 active:opacity-60"
          >
            {saving ? "완료" : "단계 저장"}
          </button>
        )}
      </div>
      {steps.length === 0 ? (
        <p className="py-8 t-text text-ink-2">아직 확인된 후속 기사가 없어요.</p>
      ) : (
        <ol className="mt-7">
          {steps.map((s, i) => (
            <li key={i} className="group relative flex gap-[17px] pb-[41px] last:pb-[30px]">
              {/* 세로선: 이 점 가운데에서 다음 단계의 점까지 이어진다 (마지막 단계는 없음) */}
              <span aria-hidden className="absolute top-[14px] -bottom-[14px] left-[5px] w-0.5 bg-[#aaa] group-last:hidden" />
              <span aria-hidden className="relative flex w-3 shrink-0 justify-center pt-2">
                <span className={cn("relative z-10 size-3 rounded-full", s.current ? "bg-ink" : "bg-[#888]")} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="t-screen">
                    {s.date}
                    <span aria-hidden>&nbsp;&nbsp;&nbsp;&nbsp;</span>
                    <span className="sr-only">, </span>
                    {s.label}
                  </p>
                  <Link href={s.href} className="touch-48 shrink-0 t-small font-bold text-ink-2 active:opacity-60">
                    기사 {s.articleCount}건 <span aria-hidden>&nbsp;›</span>
                  </Link>
                </div>
                <div className="mt-[13px] flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[17px] leading-[25px] tracking-[-0.02em]">{s.headline ?? s.text}</p>
                    {s.headline && <p className="mt-2 t-text text-ink-2">{s.text}</p>}
                  </div>
                  {saving && <ScrapButton content={s.scrap} label="저장" className="mt-0.5" />}
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
