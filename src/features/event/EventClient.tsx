"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { ScrapButton } from "@/components/ui/ScrapButton";
import { darkButtonClass } from "@/components/wf";
import { SectionTitle, sectionActionClass } from "@/components/ui";
import { ChevronUp, X } from "lucide-react";
import { readJSON, writeJSON } from "@/store/storage";
import { prefsArea, readSession } from "@/store/session";
import type { ScrapContent } from "@/store/library";

/**
 * 사건 상세 탭 2개 (와이어프레임 v2 10·11): 사건 전체 흐름 / n월 기사만 보기.
 * 반반 나눈 칸, 15px. 고른 탭은 굵게 + 3px 파란 밑줄. 방향키·Home·End 로 이동.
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
        className="sticky top-[72px] z-10 flex justify-center gap-[60px] bg-paper px-5"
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
                // v1.15 '탭 종류': 레이블 + 8px + 48×4 밑줄. 선택됨은 코발트, 선택 안됨은 text/tertiary
                "flex flex-col items-center gap-2 pt-3 pb-2 t-label-lg focus-visible:-outline-offset-4!",
                on ? "font-bold text-link" : "text-ink-3",
              )}
            >
              {t.label}
              <span aria-hidden className={cn("h-1 w-12", on ? "bg-link" : "bg-ink-3")} />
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
 * 회색 막(38%) + 흰 시트(위 모서리 16, 손잡이 44×4). 'AI 요약 다시 보기'로 다시 연다.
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
      className="sheet-slide mx-auto mt-auto mb-0 max-h-[85dvh] w-full max-w-[393px] rounded-t-[16px] bg-card p-0 text-ink backdrop:bg-scrim"
    >
      <div className="relative px-5 pt-3 pb-[calc(28px+env(safe-area-inset-bottom))]">
        <span aria-hidden className="mx-auto block h-1 w-11 rounded-full bg-neutral-300" />
        <div className="mt-4 flex items-center justify-between">
          <h2 id="summary-title" className="flex items-center gap-3 t-lead">
            <span aria-hidden className="h-1 w-6 shrink-0 bg-link" />
            사건 AI 요약
          </h2>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="사건 AI 요약 닫기"
            className="touch-48 -mr-1 flex size-8 items-center justify-center active:text-action-pressed"
          >
            <X aria-hidden size={24} strokeWidth={2} />
          </button>
        </div>
        {children}
        <button type="button" onClick={() => setOpen(false)} className={cn(darkButtonClass, "mt-8")}>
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
      <ChevronUp aria-hidden size={24} strokeWidth={2} />
      AI 요약 다시 보기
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
 * 사건 타임라인 (v1.15 §04 뉴스 흐름 타임라인): 차콜 2px 선과 12px 표식(현재 단계는 코발트),
 * 단계마다 종이색 패널(현재 단계는 노란 '선택됨')에 '단계 날짜', 오른쪽 코발트 '뉴스 n', 제목과 12px 설명.
 * '단계 저장'을 누르면 단계마다 '저장' 버튼이 나온다.
 */
export function EventTimeline({ steps }: { steps: TimelineStepView[] }) {
  const [saving, setSaving] = useState(false);
  return (
    <section aria-labelledby="timeline-title" className="pt-8">
      <SectionTitle
        id="timeline-title"
        aside={
          steps.length > 0 && (
            <button type="button" aria-pressed={saving} onClick={() => setSaving((v) => !v)} className={sectionActionClass}>
              {saving ? "완료" : "단계 저장"}
            </button>
          )
        }
      >
        사건 타임라인
      </SectionTitle>
      {steps.length === 0 ? (
        <p className="mt-8 rounded-md bg-card p-4 t-body-sm text-ink-2 shadow-default">아직 확인된 후속 기사가 없어요.</p>
      ) : (
        // v1.15 뉴스 흐름 타임라인: 흰 패널(안쪽 16) 안에 차콜 12px 표식·2px 연결선 + 종이색 뉴스흐름 패널
        <ol className="mt-8 rounded-md bg-card p-4 shadow-default">
          {steps.map((s, i) => (
            <li key={i} className="group relative flex gap-4 pb-3 last:pb-0">
              {/* 세로선: 이 점 가운데에서 다음 단계의 점까지 이어진다 (마지막 단계는 없음) */}
              <span aria-hidden className="absolute top-[18px] -bottom-[18px] left-[5px] w-[2px] timeline-rail group-last:hidden" />
              <span aria-hidden className="relative flex w-3 shrink-0 justify-center pt-3">
                <span className={cn("relative z-[1] size-3 timeline-dot", s.current && "timeline-dot-now")} />
              </span>
              <div className={cn("min-w-0 flex-1 rounded-md p-3", s.current ? "bg-highlight-soft" : "bg-paper")}>
                <div className="flex items-center justify-between gap-2">
                  <p className="t-caption text-ink-2">
                    {/* 형광펜은 앱에서 여기만: 고른 뉴스(현재 단계)의 날짜와 '현재' */}
                    <span className={cn("font-medium text-ink", s.current && "hl-underline")}>{s.label}</span>
                    <span aria-hidden>&nbsp;&nbsp;</span>
                    <span className="sr-only">, </span>
                    {s.date}
                  </p>
                  <Link href={s.href} className="touch-48 shrink-0 t-caption text-link active:text-link-pressed">
                    뉴스 {s.articleCount}
                    <span className="sr-only">건, 관련 기사 보기</span>
                  </Link>
                </div>
                <div className="mt-2 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="t-label-md">{s.headline ?? s.text}</p>
                    {s.headline && <p className="mt-1 t-caption text-ink-2">{s.text}</p>}
                  </div>
                  {saving && <ScrapButton content={s.scrap} label="저장" className="-mt-1" />}
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
