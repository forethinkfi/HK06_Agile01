"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { useRouter } from "next/navigation";
import { PageLoading } from "@/components/layout/PageLoading";
import { useMemberOnly } from "@/components/ui/FlowLogin";
import { DarkButtonLink, KeywordSearchLink, grayButtonClass } from "@/components/wf";
import { SectionTitle, sectionActionClass } from "@/components/ui";
import { TrackedLink } from "@/components/analytics/Analytics";
import { track } from "@/lib/analytics";
import { newsLink } from "@/features/timeline/newsLink";
import { ScrollRestorer } from "./FlowClient";
import { MonthStrip } from "./MonthStrip";
import { NewsAlert, type NewsAlertItem } from "./NewsAlert";
import { cn } from "@/lib/utils";
import { homeHref, shortDate, visitHome, type EventUpdate, type MonthEvent } from "@/lib/home";
import { readPrefs, savePrefs, usePrefs } from "@/store/prefs";
import { localToday, readVisit, saveVisit } from "@/store/visits";
import { readFlowPosition, saveFlowPosition } from "@/store/flowPosition";
import type { Industry } from "@/types/domain";
import { Mole } from "@/components/ui/Mole";

export interface IndustryHomeData {
  industry: Industry;
  industries: Industry[];
  /** 주소에 산업이 있었는지 (없으면 기기에 저장된 관심 산업으로 바꿔 연다) */
  industryFromUrl: boolean;
  months: string[];
  initialMonth: string;
  /** 주소에 달이 있었는지 */
  monthFromUrl: boolean;
  /** 더보기를 펼친 채로 돌아왔는지 (주소의 more=1) */
  initialExpanded: boolean;
  byMonth: Record<string, MonthEvent[]>;
  updates: EventUpdate[];
  /** 맨 위 알림에 띄우는 최신 기사 */
  news: NewsAlertItem[];
}

/** 월별 주요 뉴스는 처음에 3건만. 나머지는 '더보기' */
const MONTH_NEWS_SHOWN = 3;

/**
 * 관심 산업 홈 (와이어프레임 v2 03·04·08·13~16). 하단 탭 '월별 뉴스'의 첫 화면.
 * 로그인한 사람만 본다. 아니면 01 전체 기사로 돌려보내고 02 로그인 안내를 띄운다.
 */
export function IndustryHome({ data }: { data: IndustryHomeData }) {
  const prefs = usePrefs();
  const router = useRouter();
  // 로그인하고 돌아와도 주소로 열었던 달과 펼친 상태를 유지한다
  const fromUrl = { month: data.monthFromUrl ? data.initialMonth : null, more: data.initialExpanded };
  const member = useMemberOnly(homeHref({ industry: data.industryFromUrl ? data.industry.id : null, ...fromUrl }));

  // 주소에 산업이 없으면 마지막으로 보던 관심 산업으로 연다 (흐름이 있는 산업만)
  // 보던 산업이 없거나 목록에서 빠졌으면 관심 산업 중 첫 번째로
  const preferred = [prefs?.currentIndustry, ...(prefs?.subscriptions.map((s) => s.industryId) ?? [])].find((id) =>
    data.industries.some((i) => i.id === id && i.hasFlow),
  );
  const redirectTo = !data.industryFromUrl && preferred && preferred !== data.industry.id ? preferred : null;
  const redirectHref = redirectTo && homeHref({ industry: redirectTo, ...fromUrl });
  useEffect(() => {
    if (member && redirectHref) router.replace(redirectHref);
  }, [member, redirectHref, router]);

  if (!member || prefs === undefined || redirectTo) return <PageLoading />;
  return <Home key={data.industry.id} data={data} />;
}

function Home({ data }: { data: IndustryHomeData }) {
  const { industry } = data;
  const [month, setMonth] = useState(data.initialMonth);
  const [expanded, setExpanded] = useState(data.initialExpanded);
  // 더보기를 누르면 버튼 바로 위에 있던 뉴스(접힌 목록의 마지막)를 화면 맨 위로 올려 이어 읽게 한다
  const pivotRef = useRef<HTMLLIElement>(null);
  const scrollOnOpen = useRef(false);
  useEffect(() => {
    if (!expanded || !scrollOnOpen.current) return;
    scrollOnOpen.current = false;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    pivotRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }, [expanded]);
  // 방문 기록은 계속 남긴다 (놓친 소식 전체 화면이 지난 방문일을 쓴다)
  useEffect(() => {
    const { next } = visitHome(readVisit(industry.id), localToday());
    saveVisit(industry.id, next);
  }, [industry.id]);

  function selectMonth(m: string) {
    if (m === month) return; // 보던 달을 다시 눌러도 펼친 목록을 접지 않는다
    setMonth(m);
    setExpanded(false);
    // 고른 달을 주소에 남긴다: 사건을 보고 돌아오면 같은 달·위치로 (15 '복귀 시 월과 위치 유지')
    const url = new URL(window.location.href);
    url.searchParams.set("month", m);
    url.searchParams.delete("more");
    window.history.replaceState(null, "", url);
  }

  function toggleMore() {
    const open = !expanded;
    if (open)
      track("month_events_expand", {
        industry_id: industry.id,
        flow_year: year,
        event_month: month,
        hidden_count: hidden,
        hidden_individual_count: hidden,
      });
    scrollOnOpen.current = open;
    setExpanded(open);
    // 주소가 바뀌면 저장해 둔 위치로 스크롤되므로 비운다
    saveFlowPosition({ ...readFlowPosition(), path: "", scrollY: 0 });
    // 펼친 상태도 주소에 남긴다: 기사를 보고 돌아와도 펼친 채로
    const url = new URL(window.location.href);
    url.searchParams.set("month", month);
    if (open) url.searchParams.set("more", "1");
    else url.searchParams.delete("more");
    window.history.replaceState(null, "", url);
  }

  const events = data.byMonth[month] ?? [];
  const hidden = Math.max(0, events.length - MONTH_NEWS_SHOWN);
  const shown = expanded ? events : events.slice(0, MONTH_NEWS_SHOWN);
  const n = Number(month.slice(5, 7));
  const year = month.slice(0, 4);
  const latestMonth = data.months[data.months.length - 1];
  // 기사·사건을 보고 돌아올 주소 (15 '복귀 시 월과 위치 유지')
  const here = `/timeline?${new URLSearchParams({ industry: industry.id, month, ...(expanded ? { more: "1" } : {}) }).toString()}`;

  return (
    <>
      <header className="app-header torn-top">
        <IndustrySwitcher industries={data.industries} current={industry} />
      </header>
      {/* v1.15 03 관심 산업 홈: 제목 드롭다운 → 놓친 소식 → 월별 주요 뉴스. 구역 사이 80px */}
      <main className="flex flex-1 flex-col px-5 pt-6">
        <ScrollRestorer />
        <NewsAlert industryId={industry.id} items={data.news} />

        <section aria-labelledby="monthly-title" className="mt-20">
          <SectionTitle
            id="monthly-title"
            aside={
              month === latestMonth ? (
                <span className="t-label-sm text-ink-2">{year}년</span>
              ) : (
                <button type="button" onClick={() => selectMonth(latestMonth)} className={sectionActionClass}>
                  최신 달로
                </button>
              )
            }
          >
            월별 주요 뉴스
          </SectionTitle>
          <div className="relative mt-8">
            <YearStrip current={latestMonth.slice(0, 4)} />
            {/* Figma 13: 연도 칸 위에 발을 딛고 선 두더지 (뉴스가 2건 이상인 달). 그림 아래 12px 은 빈 여백 */}
            {events.length > 1 && <Mole pose="peek" height={60} className="absolute -top-[48px] right-12" />}
          </div>
          <div className="mt-4">
            <MonthStrip months={data.months} selected={month} onSelect={selectMonth} />
          </div>
          <div className="mt-4">
            <KeywordSearchLink href={`/search?industry=${encodeURIComponent(industry.id)}`} />
          </div>

          <SectionTitle as="h3" className="mt-12" aside={<span className="t-label-sm text-ink-2">최신순</span>}>
            {n}월 주요 뉴스 {events.length}건
          </SectionTitle>
          {events.length === 0 ? (
            <div className="mt-8 flex flex-col items-center gap-6 rounded-md bg-card p-4 shadow-default">
              <p className="pt-2 t-heading-section">{n}월에 선정된 주요 뉴스가 없어요.</p>
              <DarkButtonLink href={`/timeline/month?industry=${encodeURIComponent(industry.id)}&month=${month}`}>
                {n}월 기사 모아보기
              </DarkButtonLink>
            </div>
          ) : (
            <ol
              id="monthly-news"
              className="mt-8 flex flex-col gap-3"
              onClickCapture={() => saveFlowPosition({ ...readFlowPosition(), path: here, scrollY: window.scrollY })}
            >
              {shown.map((e, i) => (
                <li
                  key={e.id}
                  ref={i === MONTH_NEWS_SHOWN - 1 ? pivotRef : undefined}
                  className="scroll-mt-[124px]"
                >
                  {/* 뉴스 카드 - 사실,원인,전망요약 '화이트' (v1.15 §10): 날짜, 제목 18/700, 12px 보조 설명 */}
                  <TrackedLink {...newsLink(e, here, i, year)} className="flex flex-col gap-2 rounded-md bg-card p-3 shadow-default active:bg-surface">
                    <span className="t-caption text-ink-2">{shortDate(e.date)}</span>
                    <span className="t-heading-xs">{e.title}</span>
                    {e.summary && <span className="line-clamp-1 t-caption">{e.summary}</span>}
                  </TrackedLink>
                </li>
              ))}
            </ol>
          )}
          {hidden > 0 && (
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls="monthly-news"
              onClick={toggleMore}
              className={cn(grayButtonClass, "mt-4")}
            >
              {expanded ? "접기" : `더보기 (${hidden}건)`}
            </button>
          )}
          {/* Figma 15: 뉴스가 1건 이하인 달에는 목록 끝 오른쪽에서 갸웃하는 두더지 */}
          {events.length <= 1 && (
            <div className="relative z-[1] -mt-6 flex justify-end">
              <Mole pose="question" height={90} />
            </div>
          )}
        </section>
        <div className="h-6" />
      </main>
    </>
  );
}

/** 산업 드롭다운 첫 항목 '전체 산업' (서버의 ALL_INDUSTRIES 와 같은 id) */
const ALL: Industry = { id: "all", name: "전체", hasFlow: true };

/** 헤더 제목이 곧 산업 드롭다운: 제목 옆 ▾ 를 누르면 헤더 바로 아래로 산업 목록이 펼쳐진다. 바깥을 누르거나 Esc 로 닫는다 */
function IndustrySwitcher({ industries, current }: { industries: Industry[]; current: Industry }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      trigger.current?.focus();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div
      ref={box}
      className="min-w-0"
      onBlur={(e) => {
        // Tab 으로 목록을 벗어나면 닫는다
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      {/* 제목(24px) 바로 옆에 같은 크기의 chevron. 펼치면 위로 돌아간다 */}
      <h1 className="min-w-0">
        <button
          ref={trigger}
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="industry-menu"
          className="touch-48 flex min-w-0 items-center gap-1.5 t-screen active:text-action-pressed"
        >
          <span className="min-w-0 truncate">{current.id === ALL.id ? "전체 산업 흐름" : `${current.name} 산업 흐름`}</span>
          <span className="sr-only">, 산업 바꾸기</span>
          <ChevronDown
            aria-hidden
            size={24}
            strokeWidth={2.5}
            className={cn("shrink-0 transition-transform duration-200 motion-reduce:transition-none", open && "rotate-180")}
          />
        </button>
      </h1>
      {/* 목록은 헤더(sticky) 기준으로 좌우 20px 안쪽, 헤더 바로 아래에 펼친다 */}
      <ul
        id="industry-menu"
        hidden={!open}
        aria-label="산업 바꾸기"
        className="absolute top-full right-5 left-5 z-20 mt-1 max-h-[calc(100dvh-160px)] overflow-y-auto rounded-md bg-card p-1 shadow-[0_6px_16px_#3155d91f]"
      >
        {[ALL, ...industries].map((i) => {
          const active = i.id === current.id;
          return (
            <li key={i.id}>
              <button
                type="button"
                disabled={!i.hasFlow}
                aria-current={active}
                onClick={() => {
                  setOpen(false);
                  trigger.current?.focus();
                  if (active) return;
                  // 전체 산업은 '보고 있는 산업 없음'(null)으로 저장한다
                  savePrefs({ ...readPrefs(), currentIndustry: i.id === ALL.id ? null : i.id });
                  router.push(`/timeline?industry=${encodeURIComponent(i.id)}`);
                }}
                className={cn(
                  "flex h-12 w-full items-center justify-between rounded-sm px-3 t-item focus-visible:-outline-offset-2! active:bg-surface disabled:font-normal disabled:text-ink-3",
                  active && "bg-surface",
                )}
              >
                {i.id === ALL.id ? "전체 산업" : i.name}
                {active && <span aria-hidden>✓</span>}
                {!i.hasFlow && <span className="t-tiny text-ink-3">준비 중</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * 연도 칸 (Figma 13·15): 흰 패널 안 3칸. 데이터가 있는 해(올해)만 고른 상태로, 앞의 두 해는 '준비 중'.
 */
function YearStrip({ current }: { current: string }) {
  const y = Number(current);
  const years = [y - 2, y - 1, y];
  return (
    <ul aria-label="연도" className="grid grid-cols-3 gap-3 rounded-md bg-card p-4 shadow-default">
      {years.map((n) => {
        const on = n === y;
        return (
          <li key={n}>
            <button
              type="button"
              disabled={!on}
              aria-current={on ? "true" : undefined}
              className={cn(
                "flex h-[52px] w-full flex-col items-center justify-center rounded-md",
                on ? "bg-inverse t-label-lg text-white" : "bg-paper t-body-md text-ink-3",
              )}
            >
              {n}
              {!on && <span className="t-meta">준비 중</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
