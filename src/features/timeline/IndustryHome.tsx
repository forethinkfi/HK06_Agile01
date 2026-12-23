"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { useRouter } from "next/navigation";
import { PageLoading } from "@/components/layout/PageLoading";
import { useMemberOnly } from "@/components/ui/FlowLogin";
import { Chevron, DarkButtonLink, KeywordSearchLink, grayButtonClass } from "@/components/wf";
import { SectionTitle, sectionActionClass } from "@/components/ui";
import { TrackedLink } from "@/components/analytics/Analytics";
import { track } from "@/lib/analytics";
import { newsLink } from "@/features/timeline/newsLink";
import { ScrollRestorer } from "./FlowClient";
import { useDragScroll } from "@/components/ui/useDragScroll";
import { MonthStrip } from "./MonthStrip";
import { NewsAlert, type NewsAlertItem } from "./NewsAlert";
import { cn } from "@/lib/utils";
import { CHANGE_KIND_TEXT, homeHref, shortDate, updatesSince, visitHome, type EventUpdate, type MonthEvent } from "@/lib/home";
import { readPrefs, savePrefs, usePrefs } from "@/store/prefs";
import { localToday, readVisit, saveVisit } from "@/store/visits";
import { readFlowPosition, saveFlowPosition } from "@/store/flowPosition";
import type { Industry } from "@/types/domain";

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

/** 놓친 소식 카드는 앞의 몇 장만 넘겨 본다. 나머지는 '전체 보기'(05) */
const CAROUSEL_MAX = 5;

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
  // 방문 기록: undefined = 아직 안 읽음, null = 첫 방문(08)
  const [since, setSince] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    const { since: s, next } = visitHome(readVisit(industry.id), localToday());
    saveVisit(industry.id, next);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 기기 저장소는 하이드레이션 뒤에만 읽을 수 있다
    setSince(s);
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

        {since === undefined ? (
          <div className="h-[100px]" />
        ) : since === null ? (
          <FirstVisit />
        ) : (
          <Missed industryId={industry.id} since={since} updates={updatesSince(data.updates, since, localToday())} />
        )}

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
          <div className="mt-8">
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
                <li key={e.id}>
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

/** 08 첫 방문: 다음 방문부터 놓친 소식이 이 자리에 */
function FirstVisit() {
  return (
    <section aria-labelledby="first-visit-title" className="mt-20">
      <SectionTitle id="first-visit-title">놓친 소식 표시</SectionTitle>
      <div className="mt-8 rounded-md bg-card p-4 shadow-default">
        <p className="t-heading-xs">다음 방문부터 놓친 소식이 여기에 표시돼요.</p>
        <p className="mt-2 t-body-sm text-ink-2">관심 산업 소식을 모아 볼게요.</p>
      </div>
    </section>
  );
}

/** 03 펼침 / 04 접힘: 놓친 소식 요약과 카드 넘겨 보기 */
function Missed({ industryId, since, updates }: { industryId: string; since: string; updates: EventUpdate[] }) {
  const [open, setOpen] = useState(true);
  const count = updates.length;
  const fresh = updates.filter((u) => u.kind === "new").length;
  const changed = count - fresh;
  const cards = updates.slice(0, CAROUSEL_MAX);
  const showCards = open && count > 0;

  return (
    <section aria-labelledby="missed-title" className="mt-20">
      {/* 소제목: 액션 가이드 '놓친 소식 n건' (누르면 접고 펼침) + 오른쪽 코발트 기준일 */}
      <SectionTitle id="missed-title" aside={<span className="t-label-sm text-link">{shortDate(since)} 이후</span>}>
        {count > 0 ? (
          <button
            type="button"
            aria-expanded={open}
            aria-controls="missed-cards"
            onClick={() => setOpen((v) => !v)}
            className="touch-48 flex items-center gap-2 active:text-action-pressed"
          >
            놓친 소식 {count}건
            <Chevron up={open} />
            <span className="sr-only">{open ? "접기" : "펼치기"}</span>
          </button>
        ) : (
          <>놓친 소식 0건</>
        )}
      </SectionTitle>
      {/* 소제목 슬롯 배경 O: 흰 패널(안쪽 16) 안에 전체 보기 버튼과 종이색 뉴스 카드 */}
      <div className="mt-8 flex flex-col gap-4 rounded-md bg-card p-4 shadow-default">
        <DarkButtonLink href={`/missed?industry=${encodeURIComponent(industryId)}`}>전체 보기</DarkButtonLink>
        <p className="t-body-sm text-ink-2">
          {count > 0 ? (
            <>
              새 사건 {fresh}건
              <Dot />
              사건 변화 {changed}건
            </>
          ) : (
            "달라진 사건이 없어요"
          )}
        </p>
        {showCards && <MissedCarousel id="missed-cards" cards={cards} />}
      </div>
    </section>
  );
}

function Dot() {
  return <span aria-hidden>&nbsp;·&nbsp;</span>;
}

/** 놓친 소식 카드 (264×151, 겹친 흰 종이). 옆 카드가 살짝 보이게 넘겨 본다. 아래에 점과 'n / 전체' */
function MissedCarousel({ id, cards }: { id: string; cards: EventUpdate[] }) {
  const ref = useRef<HTMLUListElement>(null);
  const [index, setIndex] = useState(0);
  const drag = useDragScroll<HTMLUListElement>();

  function onScroll() {
    const el = ref.current;
    if (!el) return;
    const step = 264 + 12;
    setIndex(Math.min(cards.length - 1, Math.round(el.scrollLeft / step)));
  }

  return (
    <div id={id}>
      <ul
        ref={ref}
        onScroll={onScroll}
        {...drag}
        aria-label="놓친 소식"
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto select-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {cards.map((c, i) => (
          <li
            key={c.id}
            aria-label={`${i + 1} / ${cards.length}`}
            className="flex w-[264px] shrink-0 snap-start flex-col gap-3 paper-inset p-3"
          >
            {/* 뉴스 카드 - 사실,원인,전망요약 Default (v1.15 §10): 태그·날짜 / 오른쪽 코발트 뉴스 수, 제목 18, 12px 설명 */}
            <span className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <span className={cn("inline-flex h-[22px] items-center rounded-sm px-1.5 t-tag", c.kind === "status" ? "bg-highlight" : "bg-card")}>
                  {CHANGE_KIND_TEXT[c.kind]}
                </span>
                <span className="t-caption text-ink-2">{shortDate(c.changedAt)}</span>
              </span>
              <Link href={`/events/${c.id}/related`} className="touch-48 t-caption text-link active:text-link-pressed">
                뉴스 {c.articleCount}
                <span className="sr-only">건, 근거 기사 보기</span>
              </Link>
            </span>
            <TrackedTitle card={c} />
            <span className="line-clamp-1 t-caption">{c.summary}</span>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex items-center justify-between">
        <span className="w-12" />
        <span aria-hidden className="flex items-center gap-2">
          {cards.map((c, i) => (
            <span key={c.id} className={cn("h-1 rounded-full bg-ink transition-[width]", i === index ? "w-6" : "w-1")} />
          ))}
        </span>
        <span className="w-12 text-right t-label-sm text-ink-2">
          {index + 1} / {cards.length}
        </span>
      </div>
    </div>
  );
}

function TrackedTitle({ card }: { card: EventUpdate }) {
  return (
    <Link href={`/events/${card.id}`} className="line-clamp-2 t-heading-xs active:text-action-pressed">
      {card.title}
    </Link>
  );
}

