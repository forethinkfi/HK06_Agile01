"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { PageLoading } from "@/components/layout/PageLoading";
import { useMemberOnly } from "@/components/ui/FlowLogin";
import { DarkButtonLink, Rule, SearchIconLink } from "@/components/wf";
import { cn } from "@/lib/utils";
import { CHANGE_KIND_TEXT, daysBefore, missedSince, shortDate, updatesSince, type EventUpdate } from "@/lib/home";
import { localToday, readVisit } from "@/store/visits";
import type { Industry } from "@/types/domain";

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
    { id: "status", label: "상태 변화", count: changed },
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
      <header className="app-header">
        <Link href={home} className="touch-48 flex min-w-0 items-center gap-3 t-screen active:opacity-60">
          <span aria-hidden>‹</span>
          <span>놓친 소식</span>
          {list.length > 0 && (
            <span className="ml-1 rounded-sm bg-inverse px-1.5 py-px t-tag text-white">NEW</span>
          )}
        </Link>
        <SearchIconLink href={`/search?industry=${encodeURIComponent(industry.id)}`} />
      </header>

      <main className="flex flex-1 flex-col px-5">
        <div role="tablist" aria-label="유형" onKeyDown={onTabKey} className="flex gap-[27px] border-b border-line pt-[19px]">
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
                className={cn("relative pb-[14px] t-text", on ? "font-bold text-ink" : "text-ink-2")}
              >
                {t.label} {t.count}
                {on && <span aria-hidden className="absolute inset-x-0 -bottom-px h-[3px] bg-ink" />}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-b border-line py-[15px]">
          <span className="t-text font-bold">조회 기간</span>
          <button
            type="button"
            aria-expanded={picking}
            aria-controls="period-options"
            onClick={() => setPicking((v) => !v)}
            className="touch-48 t-small font-bold text-ink-2 active:opacity-60"
          >
            {period === "last" && since ? `${shortDate(since)} 마지막 방문 이후` : current.label}
            <span aria-hidden className="ml-2 text-[10px]">
              {picking ? "▴" : "▾"}
            </span>
          </button>
        </div>
        {picking && (
          <ul id="period-options" className="rounded-md bg-surface py-1">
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
                    }}
                    className={cn("flex h-10 w-full items-center justify-between px-4 t-text", on && "font-bold")}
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

        {list.length === 0 ? (
          <NoChange periodText={periodText} recent={updates.filter((u) => u.changedAt <= today).slice(0, 3)} home={home} />
        ) : (
          <>
            <div className="pt-[18px]">
              <p className="text-[15px] leading-[22px] font-bold">
                새 사건 {fresh}건<span aria-hidden>&nbsp;&nbsp;·&nbsp;&nbsp;</span>상태 변화 {changed}건
              </p>
              <p className="mt-[3px] t-tiny text-ink-2">기사가 아니라 사건 단위로 보여줘요</p>
            </div>
            {shown.length === 0 ? (
              <p className="py-8 t-text text-ink-2">이 기간에 {tab === "new" ? "새 사건이" : "상태 변화가"} 없어요.</p>
            ) : (
              <ul className="mt-[14px] flex flex-col gap-[14px]">
                {shown.map((u) => (
                  <li key={u.id}>
                    <UpdateCard update={u} />
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-[60px] mb-6 t-small text-ink-2">
              {period === "last" && since ? `${shortDate(since)} 방문 이후` : periodText} 변경된 사건만 최신순으로 표시해요.
            </p>
          </>
        )}
      </main>
    </>
  );
}

/** 사건 카드 (테두리 1px, 반경 10): 유형 칩 + 날짜, 제목, 요약, 근거 기사 */
function UpdateCard({ update: u }: { update: EventUpdate }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-[10px] border border-line-strong px-4 pt-[14px] pb-3">
      <span className="flex items-center gap-1.5">
        <span
          className={cn(
            "rounded-[10px] border border-ink px-2 py-0.5 t-tag",
            u.kind === "status" ? "bg-inverse text-white" : "bg-paper text-ink",
          )}
        >
          {CHANGE_KIND_TEXT[u.kind]}
        </span>
        <span className="t-tiny text-ink-2">{shortDate(u.changedAt)}</span>
      </span>
      <Link href={`/events/${u.id}`} className="text-[16px] leading-[23px] font-bold tracking-[-0.02em] active:opacity-60">
        {u.title}
      </Link>
      <p className="line-clamp-2 t-small text-ink-2">{u.summary}</p>
      <Link href={`/events/${u.id}/related`} className="touch-48 self-start t-tiny font-bold text-ink-2 active:opacity-60">
        근거 기사 {u.articleCount}건 <span aria-hidden>&nbsp;›</span>
      </Link>
    </div>
  );
}

/** 06 변동 없음: 기간을 늘리라는 안내 + 최근 사건 3건 + 홈으로 */
function NoChange({ periodText, recent, home }: { periodText: string; recent: EventUpdate[]; home: string }) {
  return (
    <section className="pt-5">
      <h2 className="t-item-lg leading-[31px]">{periodText} 달라진 사건이 없어요</h2>
      <p className="mt-[11px] t-text text-ink-2">기간을 늘리거나 아래의 최근 사건을 확인해 보세요.</p>
      <Rule className="mt-14" />
      {recent.length > 0 && (
        <>
          <h3 className="mt-[18px] t-card">최근 사건</h3>
          <ul className="mt-2">
            {recent.map((u) => (
              <li key={u.id} className="border-b border-line">
                <Link href={`/events/${u.id}`} className="flex min-h-16 items-center gap-5 active:bg-surface">
                  <span className="w-11 shrink-0 t-small text-ink-2">{shortDate(u.changedAt)}</span>
                  <span className="t-item">
                    {u.title}
                    <span aria-hidden>&nbsp;&nbsp;&nbsp;›</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
      <DarkButtonLink href={home} className="mt-7 mb-6">
        관심 산업 홈으로 돌아가기
      </DarkButtonLink>
    </section>
  );
}
