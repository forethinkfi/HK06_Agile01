"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ChevronDown } from "lucide-react";
import { useRouter } from "next/navigation";
import { PageLoading } from "@/components/layout/PageLoading";
import { headerTitleSlotClass } from "@/components/layout/TopBar";
import { useMemberOnly } from "@/components/ui/FlowLogin";
import { grayButtonClass } from "@/components/wf";
import { KeywordForm } from "@/features/search/KeywordViews";
import { ButtonLink, HighlightNewsCard, SectionTitle, TitleText, sectionActionClass } from "@/components/ui";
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
  const fromUrl = {
    month: data.monthFromUrl ? data.initialMonth : null,
    more: data.initialExpanded,
  };
  const member = useMemberOnly(
    homeHref({
      industry: data.industryFromUrl ? data.industry.id : null,
      ...fromUrl,
    }),
  );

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
    pivotRef.current?.scrollIntoView({
      behavior: reduce ? "auto" : "smooth",
      block: "start",
    });
  }, [expanded]);
  // 08 첫 방문 여부는 놓친 소식의 기준일과 별개다. 당일 재방문에도 기준일은 null일 수 있다.
  // undefined = 기기 저장소를 아직 안 읽음. 그동안은 놓친 소식을 그대로 그려 돌아올 때 스크롤 위치가 밀리지 않게 한다
  const [firstVisit, setFirstVisit] = useState<boolean | undefined>(undefined);
  const recorded = useRef(false);
  // 방문 기록은 계속 남긴다 (놓친 소식 전체 화면이 지난 방문일을 쓴다)
  useEffect(() => {
    if (recorded.current) return;
    recorded.current = true;
    const previous = readVisit(industry.id);
    const { next } = visitHome(previous, localToday());
    saveVisit(industry.id, next);
    setFirstVisit(previous === null);
  }, [industry.id]);

  // 이 화면에서 달을 직접 골랐는지 (첫 방문이라도 고른 뒤에는 목록을 보여 준다)
  const [picked, setPicked] = useState(data.monthFromUrl || data.initialExpanded);

  function selectMonth(m: string) {
    setPicked(true);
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

  const isLatest = month === latestMonth;
  // 13~16: 최신 달이 아니거나 뉴스가 없는 달은 구분선 + 'N건의 뉴스가 발견되었어요' 제목을 둔다 (04 최신 달은 카드만)
  const countTitle = !isLatest || events.length === 0;
  // Figma 08 첫 방문 홈은 검색창에서 끝난다. 그 모양은 '첫 방문 + 최신 달 첫 화면'일 때만 쓴다.
  // 주소로 다른 달이 열렸거나(사건 상세 '뒤로'·달 모아보기 '뒤로' 등) 달을 고른 뒤에는 목록을 보여 준다 (텅 빈 화면 방지)
  const hideList = firstVisit === true && isLatest && !picked;
  // '최신순' 표시: 화살표 없이 보조색 #656A70 (오너 요청 2026-12-25)
  const sortLabel = <span className="flex shrink-0 items-center t-label-sm text-ink-2">최신순</span>;

  return (
    <>
      <header className="app-header torn-top">
        <IndustrySwitcher industries={data.industries} current={industry} />
      </header>
      {/* Figma 04·13~16 관심 산업 홈: 놓친 소식 요약 → 월별 주요 뉴스. 내용물 슬롯 위 24, 구역 사이 64 */}
      <main className="flex flex-1 flex-col gap-8 px-5 pt-6 pb-6">
        <ScrollRestorer />
        {firstVisit === true && (
          // Figma 08 첫 방문 홈: '놓친 소식 표시' 소제목 + NEWS_Card(흰 바탕·그림자, 안쪽 16, 간격 8) 안내
          <section aria-labelledby="first-visit-title" className="flex flex-col gap-8">
            <SectionTitle id="first-visit-title">놓친 소식 표시</SectionTitle>
            <div className="flex flex-col gap-2 bg-card p-4 shadow-default">
              <p className="t-heading-xs text-ink">다음 방문부터 놓친 소식이 여기에 표시돼요.</p>
              <p className="self-end t-caption text-ink-2">{latestMonth.slice(0, 4)}년</p>
            </div>
          </section>
        )}
        {firstVisit !== true && data.news.length > 0 && (
          <div className="relative">
            <NewsAlert industryId={industry.id} items={data.news} />
            {/* Figma 04: 최신 달에는 요약 패널 왼쪽 위에서 손 흔드는 두더지. 위 프레임과 겹치지 않게 31×32, 패널에 반쯤 걸침 (오너 시안 2026-12-25) */}
            {isLatest && (
              <Image
                src="/figma/B/mole-hello.webp"
                alt=""
                aria-hidden
                width={31}
                height={32}
                className="pointer-events-none absolute -top-[17px] left-2 select-none"
              />
            )}
          </div>
        )}

        <section aria-labelledby="monthly-title" className="flex flex-col gap-8">
          <SectionTitle
            id="monthly-title"
            aside={
              isLatest ? (
                sortLabel
              ) : (
                <button type="button" onClick={() => selectMonth(latestMonth)} className={sectionActionClass}>
                  최신 달로
                </button>
              )
            }
          >
            월별 주요 뉴스
          </SectionTitle>

          <div className="flex flex-col gap-4">
            <div className="relative">
              <YearStrip current={latestMonth.slice(0, 4)} />
              {/* 연도 칸 위에 발을 딛고 선 두더지 (Figma 13): 2026 카드(왼쪽 237·위 16) 윗면에 발이 닿게 (오너 요청 2026-12-26). 오너 요청(2026-12-24)으로 최신 달·뉴스 수와 상관없이 늘 보인다 */}
              <Mole pose="peek" height={60} className="absolute -top-[32px] left-[256px]" />
            </div>
            <MonthStrip months={data.months} selected={month} onSelect={selectMonth} />
            {/* 홈에서 바로 입력해 검색한다 (오너 요청 2026-12-26: 검색 화면을 거치지 않고 결과로) */}
            <KeywordForm industryId={industry.id} initial="" />
          </div>

          {/* Figma 08 첫 방문 홈은 검색창에서 끝난다 (오너 결정 2026-12-24: 전부 Figma 대로) → hideList 참고 */}
          {!hideList && (
            <div className="flex flex-col gap-4">
              {countTitle && (
                <>
                  <hr className="border-0 border-t border-line" />
                  <TitleText as="h3" aside={events.length > 0 ? sortLabel : undefined}>
                    {events.length === 0 ? `${n}월에 선정된 주요 뉴스가 없어요!` : `${events.length}건의 뉴스가 발견되었어요`}
                  </TitleText>
                </>
              )}
              {!countTitle && (
                <h3 className="sr-only">
                  {n}월 주요 뉴스 {events.length}건
                </h3>
              )}
              {events.length > 0 && (
                <ol
                  id="monthly-news"
                  className="flex flex-col gap-4"
                  onClickCapture={() =>
                    saveFlowPosition({
                      ...readFlowPosition(),
                      path: here,
                      scrollY: window.scrollY,
                    })
                  }
                >
                  {shown.map((e, i) => (
                    <li key={e.id} ref={i === MONTH_NEWS_SHOWN - 1 ? pivotRef : undefined} className="scroll-mt-[124px]">
                      {/* NEWS_Summary 타이틀 작게 (v1.22): 형광펜 제목 + 오른쪽 날짜, 아래 한 줄 요약 */}
                      <TrackedLink {...newsLink(e, here, i, year)} className="block active:[&>div]:bg-surface">
                        <HighlightNewsCard
                          title={e.title}
                          titleAs="span"
                          meta={shortDate(e.date)}
                          description={e.summary ?? undefined}
                        />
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
                  className={grayButtonClass}
                >
                  {expanded ? "접기" : `더보기 (${hidden}건)`}
                </button>
              )}
            </div>
          )}
        </section>

        {/* Figma 2199:30309 16: 뉴스가 없는 달은 구역 아래 차콜 버튼으로 그 달 기사 모아보기. 버튼 안 오른쪽에 카메라 두더지(49×51) */}
        {!hideList && events.length === 0 && (
          <ButtonLink href={`/timeline/month?industry=${encodeURIComponent(industry.id)}&month=${month}`} className="relative">
            {n}월 기사 모두 보기
            <Mole pose="camera" height={51} className="pointer-events-none absolute top-0 right-2" />
          </ButtonLink>
        )}
      </main>
    </>
  );
}

/** 검색 화면에서 산업을 바꿀 때: 화면에서 고른 달(주소에 바로 반영됨)을 처음 받은 값보다 우선한다 */
function keepFromUrl(): Record<string, string> {
  const month = new URLSearchParams(window.location.search).get("month");
  return month ? { month } : {};
}

/** 산업 드롭다운 첫 항목 '전체 산업' (서버의 ALL_INDUSTRIES 와 같은 id) */
const ALL: Industry = { id: "all", name: "전체", hasFlow: true };

/**
 * 헤더 제목이 곧 산업 드롭다운: 제목 옆 ▾ 를 누르면 헤더 바로 아래로 산업 목록이 펼쳐진다. 바깥을 누르거나 Esc 로 닫는다.
 * 기본은 산업 홈(/timeline)으로 간다. target 을 주면 그 주소에 keep 값(검색어·달 등)을 그대로 두고 industry 만 바꿔 간다 (07-A·07-C 검색).
 */
export function IndustrySwitcher({
  industries,
  current,
  withAll = true,
  target,
}: {
  industries: Industry[];
  current: Industry;
  /** 목록 첫 항목 '전체 산업'을 둘지 */
  withAll?: boolean;
  target?: { path: string; keep: Record<string, string> };
}) {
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
      className="contents"
      onBlur={(e) => {
        // Tab 으로 목록을 벗어나면 닫는다
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      {/* Figma TITLE_Page Variant2 (v1.22): 가운데 산업 이름(t-page) + 차콜 바탕 4px 모서리 chevron-down 상자, 사이 16.
          하단 탭 '산업흐름'의 첫 화면이라 뒤로(<)는 두지 않는다 (오너 결정 2026-12-24) */}
      <h1 className={headerTitleSlotClass}>
        <button
          ref={trigger}
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="industry-menu"
          // 산업 이름이 헤더 가운데에 오고, 열기 표시(20)는 이름 오른쪽 6px 에 붙는다 (오너 요청 2026-12-26)
          className="touch-48 relative flex max-w-[260px] min-w-0 items-center text-ink active:text-action-pressed"
        >
          <span className="min-w-0 truncate t-page">{current.id === ALL.id ? "전체" : current.name}</span>
          <span className="sr-only">, 산업 바꾸기</span>
          <span aria-hidden className="absolute top-1/2 left-[calc(100%+6px)] flex size-5 translate-y-[calc(-50%+1px)] items-center justify-center rounded-sm bg-inverse text-paper">
            <ChevronDown
              size={16}
              strokeWidth={2.5}
              className={cn("transition-transform duration-200 motion-reduce:transition-none", open && "rotate-180")}
            />
          </span>
        </button>
      </h1>
      {/* 목록은 헤더(sticky) 기준으로 좌우 20px 안쪽, 헤더 바로 아래에 펼친다 */}
      <ul
        id="industry-menu"
        hidden={!open}
        aria-label="산업 바꾸기"
        className="absolute top-full right-5 left-5 z-20 mt-1 max-h-[calc(100dvh-160px)] overflow-y-auto rounded-md bg-card p-1 shadow-[0_6px_16px_#3155d91f]"
      >
        {(withAll ? [ALL, ...industries] : industries).map((i) => {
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
                  savePrefs({
                    ...readPrefs(),
                    currentIndustry: i.id === ALL.id ? null : i.id,
                  });
                  router.push(
                    target
                      ? `${target.path}?${new URLSearchParams({ ...target.keep, ...keepFromUrl(), industry: i.id }).toString()}`
                      : `/timeline?industry=${encodeURIComponent(i.id)}`,
                  );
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
 * 연도 다이얼 (Figma 1839:27616): 흰 패널(안쪽 16·모서리 8) 안 100×46 칩 3개(모서리 4).
 * 고른 해는 차콜 바탕·종이색 14 Medium, 나머지는 종이색 바탕·차콜 14 Regular.
 * 데이터가 있는 해(올해)만 고를 수 있고, 앞의 두 해는 '준비 중'.
 */
function YearStrip({ current }: { current: string }) {
  const y = Number(current);
  const years = [y - 2, y - 1, y];
  return (
    <ul aria-label="연도" className="flex items-center justify-between rounded-md bg-card p-4">
      {years.map((n) => {
        const on = n === y;
        return (
          <li key={n}>
            <button
              type="button"
              disabled={!on}
              aria-current={on ? "true" : undefined}
              className={cn(
                "flex h-[46px] w-[100px] flex-col items-center justify-center rounded-sm",
                on ? "bg-inverse t-label-md text-paper" : "bg-paper t-body-sm text-ink",
              )}
            >
              {n}
              {!on && <span className="text-[10px] leading-3 text-ink-3">준비 중</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
