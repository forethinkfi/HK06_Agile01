"use client";

import { ChevronLeft } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { PageLoading } from "@/components/layout/PageLoading";
import { useMemberOnly } from "@/components/ui/FlowLogin";
import { Chevron, DarkButtonLink, SearchIconLink } from "@/components/wf";
import { SectionTitle } from "@/components/ui";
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
      <header className="app-header torn-top">
        <Link href={home} className="touch-48 flex min-w-0 items-center gap-3 t-screen active:text-action-pressed">
          <ChevronLeft aria-hidden size={24} strokeWidth={2} className="shrink-0" />
          <span>놓친 소식 전체</span>
          {list.length > 0 && (
            <span className="ml-1 inline-flex h-[22px] items-center rounded-sm bg-highlight px-1.5 t-tag">NEW</span>
          )}
        </Link>
        <SearchIconLink href={`/search?industry=${encodeURIComponent(industry.id)}`} />
      </header>

      <main className="flex flex-1 flex-col px-5 pt-6">
        <SectionTitle>기사가 아니라 사건 단위로 보여줘요</SectionTitle>
        {/* v1.15 '탭 종류': 레이블 + 8px + 48×4 밑줄 */}
        <div role="tablist" aria-label="유형" onKeyDown={onTabKey} className="mt-6 flex gap-6">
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
                className={cn("flex flex-col items-center gap-2 t-label-md", on ? "font-bold text-link" : "text-ink-3")}
              >
                {t.label} {t.count}
                <span aria-hidden className={cn("h-1 w-12", on ? "bg-link" : "bg-ink-3")} />
              </button>
            );
          })}
        </div>

        <SectionTitle as="h2" className="mt-8" marker={false}>
          조회 기간
        </SectionTitle>
        {/* v1.15 드롭다운 */}
        <button
          type="button"
          aria-expanded={picking}
          aria-controls="period-options"
          onClick={() => setPicking((v) => !v)}
          className="mt-3 flex h-[52px] w-full items-center justify-between gap-3 rounded-md bg-card px-4 t-label-lg shadow-default active:bg-surface"
        >
          {period === "last" && since ? `${shortDate(since)} 마지막 방문 이후` : current.label}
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
                    }}
                    className={cn("flex h-12 w-full items-center justify-between rounded-sm px-3 t-body-md active:bg-surface", on && "bg-paper font-medium")}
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
            <p className="mt-8 t-heading-section">
              새 사건 {fresh}건 · 사건 변화 {changed}건
            </p>
            {shown.length === 0 ? (
              <p className="mt-4 rounded-md bg-card p-4 t-body-sm text-ink-2 shadow-default">이 기간에 {tab === "new" ? "새 사건이" : "사건 변화가"} 없어요.</p>
            ) : (
              <ul className="mt-4 flex flex-col gap-3">
                {shown.map((u) => (
                  <li key={u.id}>
                    <UpdateCard update={u} />
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-8 mb-6 t-meta text-ink-2">
              {period === "last" && since ? `${shortDate(since)} 방문 이후` : periodText} 변경된 사건만 최신순으로 표시해요.
            </p>
          </>
        )}
      </main>
    </>
  );
}

/** 사건 카드 (흰 종이): 유형 칩 + 날짜, 제목, 요약, 근거 기사 */
function UpdateCard({ update: u }: { update: EventUpdate }) {
  return (
    <div className="flex flex-col gap-2 bg-card p-4 shadow-default">
      <span className="flex items-center gap-1.5">
        <span
          className={cn(
            "inline-flex h-[22px] items-center rounded-sm px-1.5 t-tag text-ink",
            u.kind === "status" ? "bg-highlight" : "bg-paper",
          )}
        >
          {CHANGE_KIND_TEXT[u.kind]}
        </span>
        <span className="t-tiny text-ink-2">{shortDate(u.changedAt)}</span>
      </span>
      <Link href={`/events/${u.id}`} className="t-heading-xs active:text-action-pressed">
        {u.title}
      </Link>
      <p className="line-clamp-2 t-caption">{u.summary}</p>
      <Link href={`/events/${u.id}/related`} className="touch-48 self-start t-caption text-link active:text-link-pressed">
        근거 기사 {u.articleCount}건
      </Link>
    </div>
  );
}

/** 06 변동 없음: 기간을 늘리라는 안내 + 최근 사건 3건 + 홈으로 */
function NoChange({ periodText, recent, home }: { periodText: string; recent: EventUpdate[]; home: string }) {
  return (
    <section className="mt-8">
      <h2 className="t-lead">{periodText} 달라진 사건이 없어요</h2>
      <p className="mt-2 t-body-sm text-ink-2">기간을 늘리거나 아래의 최근 사건을 확인해 보세요.</p>
      {recent.length > 0 && (
        <>
          <SectionTitle as="h3" className="mt-12">
            최근 사건
          </SectionTitle>
          <ul className="mt-8 flex flex-col gap-3">
            {recent.map((u) => (
              <li key={u.id}>
                <Link href={`/events/${u.id}`} className="flex flex-col gap-2 p-4 paper-card">
                  <span className="t-heading-section">{u.title}</span>
                  <span className="self-end t-meta text-ink-3">{shortDate(u.changedAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
      <DarkButtonLink href={home} className="mt-8 mb-6">
        관심 산업 홈으로 돌아가기
      </DarkButtonLink>
    </section>
  );
}
