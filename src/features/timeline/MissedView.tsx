"use client";

import { ChevronLeft } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { PageLoading } from "@/components/layout/PageLoading";
import { useMemberOnly } from "@/components/ui/FlowLogin";
import { Chevron } from "@/components/wf";
import { NewsSummaryCard, SectionTitle } from "@/components/ui";
import { Mole } from "@/components/ui/Mole";
import { cn } from "@/lib/utils";
import { CHANGE_KIND_TEXT, daysBefore, missedSince, shortDate, updatesSince, type EventUpdate } from "@/lib/home";
import { localToday, readVisit } from "@/store/visits";
import type { Industry } from "@/types/domain";
import { headerTitleSlotClass } from "@/components/layout/TopBar";

type Period = "last" | "7" | "30";
type Tab = "all" | "new" | "status";

/**
 * 05 놓친 소식 전체 · 06 변동 없음 (와이어프레임 v2).
 * 기준일은 홈과 같다(마지막 방문일). 기간을 바꾸면 유형별 건수와 목록을 함께 바꾼다.
 */
export function MissedView({ industry, updates }: { industry: Industry; updates: EventUpdate[] }) {
  const home = `/timeline?industry=${encodeURIComponent(industry.id)}`;
  const member = useMemberOnly(`/missed?industry=${encodeURIComponent(industry.id)}`);
  // undefined = 아직 안 읽음, null = 지난 방문 기록 없음
  const [since, setSince] = useState<string | null | undefined>(undefined);
  const [today, setToday] = useState("");
  const [period, setPeriod] = useState<Period>("last");
  const [tab, setTab] = useState<Tab>("all");
  const [picking, setPicking] = useState(false);
  const periodBox = useRef<HTMLDivElement>(null);
  const periodButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!picking) return;
    function outside(e: PointerEvent) {
      if (!periodBox.current?.contains(e.target as Node)) setPicking(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [picking]);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    const t = localToday();
    const s = missedSince(readVisit(industry.id), t);
    /* eslint-disable react-hooks/set-state-in-effect -- 기기 저장소는 하이드레이션 뒤에만 읽을 수 있다 */
    setToday(t);
    setSince(s);
    if (!s) setPeriod("7");
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [industry.id]);

  if (!member || since === undefined) return <PageLoading />;

  const options: { id: Period; label: string }[] = [
    ...(since ? [{ id: "last" as const, label: `마지막 방문 이후 (${shortDate(since)})` }] : []),
    { id: "7", label: "최근 7일" },
    { id: "30", label: "최근 30일" },
  ];
  const current = options.find((o) => o.id === period) ?? options[0];
  const cutoff = period === "last" && since ? since : daysBefore(today, period === "30" ? 30 : 7);
  const list = updatesSince(updates, cutoff, today);
  const fresh = list.filter((u) => u.kind === "new").length;
  const changed = list.length - fresh;
  const shown = tab === "all" ? list : list.filter((u) => u.kind === tab);
  const periodText = period === "last" && since ? "마지막 방문 이후" : `최근 ${period === "30" ? 30 : 7}일 동안`;

  const tabs: { id: Tab; label: string; count: number }[] = [
    { id: "all", label: "전체", count: list.length },
    { id: "new", label: "새 사건", count: fresh },
    { id: "status", label: "사건 변화", count: changed },
  ];

  // WAI-ARIA 탭: 방향키·Home·End 로 이동하며 바로 고른다
  function onTabKey(e: KeyboardEvent<HTMLDivElement>) {
    const i = tabs.findIndex((t) => t.id === tab);
    let next = -1;
    if (e.key === "ArrowRight") next = (i + 1) % tabs.length;
    else if (e.key === "ArrowLeft") next = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    if (next < 0) return;
    e.preventDefault();
    setTab(tabs[next].id);
    tabRefs.current[tabs[next].id]?.focus();
  }

  return (
    <>
      {/* Figma 05·06 TITLE_Page: 뒤로(24) + 12 + '놓친 소식' 24 */}
      <header className="app-header torn-top">
        <Link href={home} aria-label="뒤로 가기" className="touch-48 flex shrink-0 items-center text-ink active:text-action-pressed">
          <ChevronLeft aria-hidden size={24} strokeWidth={2} />
        </Link>
        <h1 className={headerTitleSlotClass}>
          <span className="min-w-0 truncate t-page">놓친 소식</span>
        </h1>
      </header>

      {/* 내용물 슬롯: 위 24, 구역 사이 64 */}
      <main className="flex flex-1 flex-col gap-8 px-5 pt-6 pb-6">
        <section className="flex flex-col gap-8">
          <SectionTitle as="h2">조회 기간</SectionTitle>
          <div className="flex flex-col gap-4">
            {/* DROPDOWN (454:120): 353×52, 흰 바탕·그림자, label/large, 20px chevron */}
            <div
              ref={periodBox}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) setPicking(false);
              }}
              onKeyDown={(e) => {
                if (picking && e.key === "Escape") {
                  setPicking(false);
                  periodButton.current?.focus();
                }
              }}
            >
              <button
                ref={periodButton}
                type="button"
                aria-expanded={picking}
                aria-controls={picking ? "period-options" : undefined}
                onClick={() => setPicking((v) => !v)}
                className="flex h-[52px] w-full items-center justify-between gap-3 rounded-md bg-card px-4 t-label-lg text-ink shadow-default active:bg-surface"
              >
                <span className="min-w-0 truncate">{current.label}</span>
                <Chevron up={picking} />
              </button>
              {picking && (
                <ul id="period-options" className="mt-2 rounded-md bg-card p-1 shadow-default">
                  {options.map((o) => {
                    const on = o.id === current.id;
                    return (
                      <li key={o.id}>
                        <button
                          type="button"
                          aria-pressed={on}
                          onClick={() => {
                            setPeriod(o.id);
                            setPicking(false);
                            periodButton.current?.focus();
                          }}
                          className={cn(
                            "flex h-12 w-full items-center justify-between rounded-sm px-3 t-body-md active:bg-surface",
                            on && "bg-paper font-medium",
                          )}
                        >
                          {o.label}
                          {on && (
                            <span aria-hidden className="t-item">
                              ✓
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </section>

        {list.length === 0 ? (
          <NoChange periodText={periodText} recent={updates.filter((u) => u.changedAt <= today).slice(0, 3)} />
        ) : (
          <section aria-label={`${periodText} 새 사건 ${fresh}건 · 사건 변화 ${changed}건`} className="flex flex-col gap-8">
            {/* TAB (Figma 05): 좌우 32 안쪽에 세 탭. 각 탭 위 오른쪽에 건수 배지(22px, 고른 탭은 코발트), 아래 48×4 밑줄 */}
            <div role="tablist" aria-label="유형" onKeyDown={onTabKey} className="flex items-center justify-between px-8">
              {tabs.map((t) => {
                const on = t.id === tab;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    ref={(el) => {
                      tabRefs.current[t.id] = el;
                    }}
                    aria-selected={on}
                    tabIndex={on ? 0 : -1}
                    onClick={() => setTab(t.id)}
                    className={cn("flex w-[95px] flex-col items-end", t.id === "all" && "w-[101px]")}
                  >
                    <span
                      className={cn(
                        "flex min-w-[22px] items-center justify-center rounded-t-md rounded-br-md rounded-bl-sm px-px t-caption text-white",
                        on ? "bg-link" : "bg-ink-3",
                      )}
                    >
                      <span className="sr-only">, </span>
                      {t.count}
                      <span className="sr-only">건</span>
                    </span>
                    <span className="flex w-full flex-col items-center gap-2">
                      <span className={cn("t-heading-section", on ? "text-link" : "text-ink-3")}>{t.label}</span>
                      <span aria-hidden className={cn("h-1 w-12", on ? "bg-link" : "bg-ink-3")} />
                    </span>
                  </button>
                );
              })}
            </div>
            {shown.length === 0 ? (
              <p className="rounded-md bg-card p-4 t-body-sm text-ink-2 shadow-default">
                이 기간에 {tab === "new" ? "새 사건이" : "사건 변화가"} 없어요.
              </p>
            ) : (
              <ul className="flex flex-col gap-4">
                {shown.map((u) => (
                  <li key={u.id}>
                    <UpdateCard update={u} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </main>
    </>
  );
}

/** 사건 카드 = NEWS_SummaryCard 화이트: 유형 태그(사건 변화는 노랑) + 날짜, 오른쪽 '뉴스 N'(근거 기사), 제목 18, 설명 12 */
function UpdateCard({ update: u }: { update: EventUpdate }) {
  return (
    <NewsSummaryCard
      tag={CHANGE_KIND_TEXT[u.kind]}
      tagTone={u.kind === "status" ? "highlight" : "gray"}
      meta={shortDate(u.changedAt)}
      right={
        <Link
          href={`/events/${u.id}/related`}
          aria-label={`근거 기사 ${u.articleCount}건`}
          className="touch-48 t-heading-section text-link active:text-link-pressed"
        >
          뉴스 {u.articleCount}
        </Link>
      }
      title={
        <Link href={`/events/${u.id}`} className="active:text-action-pressed">
          {u.title}
        </Link>
      }
      description={<span className="t-caption">{u.summary}</span>}
      descriptionClamp={2}
    />
  );
}

/** 06 변동 없음: 돋보기 두더지 + 코발트 '달라진 사건이 없어요' + 최근 사건 3건 (NEWS_Card) */
function NoChange({ periodText, recent }: { periodText: string; recent: EventUpdate[] }) {
  return (
    <>
      {/* TITLE_Text 코발트 (좌우 54 안쪽), 왼쪽에 60×62 두더지 */}
      <div className="relative">
        <Mole pose="magnifier" height={62} className="absolute -top-[15px] left-0" />
        <h2 className="pl-14 t-heading-sm text-link">
          <span className="sr-only">{periodText} </span>달라진 사건이 없어요
        </h2>
      </div>
      {recent.length > 0 && (
        <section className="flex flex-col gap-8">
          <SectionTitle as="h3">최근 사건</SectionTitle>
          <ul className="flex flex-col gap-4">
            {recent.map((u) => (
              <li key={u.id}>
                {/* NEWS_Card: 흰 바탕·그림자, 안쪽 16, 간격 8, 제목 18/700, 오른쪽 날짜 12 */}
                <Link href={`/events/${u.id}`} className="flex flex-col gap-2 bg-card p-4 shadow-default active:bg-surface">
                  <span className="t-heading-xs text-ink">{u.title}</span>
                  <span className="self-end t-caption text-ink-2">{shortDate(u.changedAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
