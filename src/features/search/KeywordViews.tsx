"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { WfSheet } from "@/components/WfSheet";
import { darkButtonClass, grayButtonClass, Rule } from "@/components/wf";
import { TrackedLink } from "@/components/analytics/Analytics";
import { MonthStrip } from "@/features/timeline/MonthStrip";
import { track } from "@/lib/analytics";
import { shortDate } from "@/lib/home";
import { KEYWORD_EVENTS_FIRST, searchHref, type KeywordEvidence } from "@/lib/keyword";
import { usePrefs } from "@/store/prefs";
import { cn } from "@/lib/utils";

/** 화면으로 내려보내는 가벼운 기사 */
export interface ArticleLite {
  id: string;
  title: string;
  publisher: string;
  publishedAt: string;
}

export interface KeywordEventLite {
  id: string;
  title: string;
  date: string;
  summary: string;
  industryName: string;
}

export interface KeywordSummaryData {
  query: string;
  /** 검색 범위 이름 ('전체 산업' 또는 산업 이름) */
  scopeName: string;
  /** '검색 결과 전체' 또는 '최근 사건 5건' (요약에 넣은 범위) */
  scopeText: string;
  /** 요약에 넣은 사건의 기간 '2026년 9월~12월' */
  rangeText: string;
  lines: { month: string; text: string }[];
  evidence: KeywordEvidence[];
}


// ───────────── 검색칸 (07-A·07) ─────────────

/** 회색 검색칸(320×48, 반경 9) + '지우기 ×'. 제출하면 키워드별 흐름(07)으로 */
export function KeywordForm({
  industryId,
  initial,
  withButton,
  scope = null,
  between,
}: {
  industryId: string;
  initial: string;
  withButton: boolean;
  /** 검색 범위 (null = 전체 산업). 새 검색어에도 유지 */
  scope?: string | null;
  /** 검색칸과 안내 사이에 넣을 것 (07-A 범위 칩) */
  between?: ReactNode;
}) {
  const router = useRouter();
  const [value, setValue] = useState(initial);

  function submit(e: FormEvent) {
    e.preventDefault();
    const q = value.trim().slice(0, 50);
    if (!q) return;
    router.push(searchHref(industryId, q, undefined, scope));
  }

  return (
    <form role="search" onSubmit={submit} className="flex flex-col">
      <div className="flex h-12 items-center gap-2 rounded-[9px] bg-surface pr-3 pl-[15px] focus-within:ring-2 focus-within:ring-ink">
        <label htmlFor="keyword-q" className="sr-only">
          키워드
        </label>
        <input
          id="keyword-q"
          name="q"
          type="search"
          enterKeyHint="search"
          maxLength={50}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="사건명, 기업명, 키워드"
          className="h-full min-w-0 flex-1 bg-transparent t-item-md outline-none focus-visible:outline-none placeholder:font-normal placeholder:text-ink-2 [&::-webkit-search-cancel-button]:hidden"
        />
        {value && (
          <button
            type="button"
            onClick={() => setValue("")}
            className="touch-48 shrink-0 t-small font-bold text-ink-2 active:opacity-60"
          >
            지우기&nbsp;&nbsp;×
          </button>
        )}
      </div>
      {between}
      {withButton && (
        <>
          <p className="mt-[30px] t-text text-ink-2">사건명, 기업명 또는 키워드를 입력하세요.</p>
          <button type="submit" disabled={!value.trim()} className={cn(darkButtonClass, "mt-[33px] disabled:opacity-40")}>
            검색하기
          </button>
        </>
      )}
    </form>
  );
}

// ───────────── 키워드별 흐름 (07·07-C·D·E) ─────────────

export interface KeywordFlowData {
  industryId: string;
  /** 검색 범위 (null = 전체 산업) */
  scope: string | null;
  /** 범위 칩에 쓸 산업 목록 */
  industries: { id: string; name: string }[];
  query: string;
  months: string[];
  initialMonth: string;
  eventsByMonth: Record<string, KeywordEventLite[]>;
  articleCounts: Record<string, number>;
  articlesByMonth: Record<string, ArticleLite[]>;
  summary: KeywordSummaryData | null;
}

/** 한 달 관련 기사는 앞의 몇 건만 보여주고 나머지는 07-F 모아보기로 */
const MONTH_ARTICLES_SHOWN = 3;

export function KeywordFlow({ data }: { data: KeywordFlowData }) {
  const [month, setMonth] = useState(data.initialMonth);
  const [expanded, setExpanded] = useState(false);
  const events = data.eventsByMonth[month] ?? [];
  const articles = data.articlesByMonth[month] ?? [];
  const articleCount = data.articleCounts[month] ?? 0;
  const n = Number(month.slice(5, 7));
  const year = month.slice(0, 4);
  const shown = expanded ? events : events.slice(0, KEYWORD_EVENTS_FIRST);
  const hidden = events.length - KEYWORD_EVENTS_FIRST;
  const here = searchHref(data.industryId, data.query, month, data.scope);
  const monthHref = `/search/month?${new URLSearchParams({
    q: data.query,
    industry: data.industryId,
    ...(data.scope ? { scope: data.scope } : {}),
    month,
  }).toString()}`;
  // 결과가 여러 해에 걸치면 달 앞에 연도를 붙인다 (월 선택 칸에는 연도가 없다)
  const multiYear = data.months[0]?.slice(0, 4) !== data.months[data.months.length - 1]?.slice(0, 4);
  const monthTitle = multiYear ? `${year}년 ${n}월` : `${n}월`;
  const otherMonths = data.months.filter((m) => m !== month && (data.eventsByMonth[m]?.length ?? 0) > 0).slice(-3);

  function selectMonth(m: string) {
    setMonth(m);
    setExpanded(false);
    // 고른 달을 주소에 남긴다: 기사를 보고 돌아오면 같은 달 (18 '뒤로 가면 선택한 기간과 검색어 유지')
    const url = new URL(window.location.href);
    url.searchParams.set("month", m);
    window.history.replaceState(null, "", url);
  }

  return (
    <>
      <section aria-label="키워드 흐름" className="pt-[19px]">
        <ScopeChips data={data} />
        <div className="mt-6">
          <MonthStrip months={data.months} selected={month} onSelect={selectMonth} variant="keyword" />
        </div>
      </section>

      <section aria-labelledby="keyword-events-title" className="pt-[26px]">
        <div className="flex items-baseline justify-between gap-3 pb-[19px]">
          <h3 id="keyword-events-title" className="t-item-lg">
            {monthTitle} 주요 뉴스&nbsp;&nbsp;{events.length}건
          </h3>
          {events.length > 1 && <span className="t-small font-bold text-ink-2">최신순</span>}
        </div>
        <Rule />
        {events.length === 0 ? (
          <div className="pt-[25px]">
            <p className="t-item-md">{monthTitle}에 선정된 주요 뉴스가 없어요.</p>
            <p className="mt-[17px] t-text text-ink-2">
              {articleCount > 0 ? `‘${data.query}’ 관련 기사는 ${articleCount}건 있어요.` : `‘${data.query}’ 관련 기사도 없어요.`}
            </p>
            {articleCount > 0 && (
              <Link href={monthHref} className={cn(grayButtonClass, "mt-9 h-12 rounded-md t-item")}>
                {n}월 관련 기사 모아보기 <span aria-hidden>&nbsp;›</span>
              </Link>
            )}
          </div>
        ) : (
          <>
            <ol id="keyword-events">
              {shown.map((e, i) => (
                <li key={e.id} className="border-b border-line">
                  <TrackedLink
                    href={`/events/${e.id}`}
                    select={{ kind: "event", id: e.id, origin: "monthly_list", listPosition: i + 1, flowYear: year }}
                    className="flex flex-col pt-[13px] pb-[18px] active:bg-surface"
                  >
                    <span className="t-small text-ink-2">
                      {shortDate(e.date)}
                      <span aria-hidden>&nbsp;&nbsp;&nbsp;·&nbsp;&nbsp;&nbsp;</span>
                      {e.industryName}
                    </span>
                    <span className="mt-[9px] flex items-baseline gap-3">
                      <span className="min-w-0 flex-1 t-item-md">{e.title}</span>
                      <span aria-hidden className="shrink-0 t-item-lg text-ink-2">
                        ›
                      </span>
                    </span>
                    {e.summary && <span className="mt-[11px] line-clamp-2 t-small text-ink-2">{e.summary}</span>}
                  </TrackedLink>
                </li>
              ))}
            </ol>
            {hidden > 0 && (
              <button
                type="button"
                aria-expanded={expanded}
                aria-controls="keyword-events"
                onClick={() => {
                  if (!expanded)
                    track("month_events_expand", {
                      industry_id: data.industryId,
                      flow_year: year,
                      event_month: month,
                      hidden_count: hidden,
                      hidden_individual_count: hidden,
                    });
                  setExpanded((v) => !v);
                }}
                className={cn(grayButtonClass, "mt-[10px] h-11 rounded-md")}
              >
                {expanded ? (
                  <>
                    접기 <span aria-hidden>&nbsp;−</span>
                  </>
                ) : (
                  <>
                    나머지 {hidden}건 더보기 <span aria-hidden>&nbsp;+</span>
                  </>
                )}
              </button>
            )}

            {articleCount > 0 && (
              <section aria-labelledby="keyword-articles-title" className="pt-12">
                <div className="flex items-baseline justify-between gap-3 pb-[15px]">
                  <h3 id="keyword-articles-title" className="t-item-lg">
                    {n}월 관련 기사&nbsp;&nbsp;{articleCount}건
                  </h3>
                  <span className="t-small font-bold text-ink-2">최신순</span>
                </div>
                <Rule />
                <ArticleRows articles={articles.slice(0, MONTH_ARTICLES_SHOWN)} from={here} />
                {articleCount > MONTH_ARTICLES_SHOWN && (
                  <Link href={monthHref} className={cn(grayButtonClass, "mt-3 h-11 rounded-md")}>
                    {n}월 관련 기사 모두 보기 <span aria-hidden>&nbsp;›</span>
                  </Link>
                )}
              </section>
            )}
          </>
        )}

        {otherMonths.length > 0 && (
          <section aria-labelledby="other-months-title" className="pt-4">
            <h3 id="other-months-title" className="t-item">
              다른 달의 소식
            </h3>
            <ul className="mt-[7px] grid grid-cols-3 gap-2">
              {otherMonths.map((m) => (
                <li key={m}>
                  <button
                    type="button"
                    onClick={() => {
                      selectMonth(m);
                      window.scrollTo({ top: 0 });
                    }}
                    className="flex h-[42px] w-full items-center justify-center rounded-[7px] bg-surface t-text font-bold active:bg-neutral-300"
                  >
                    {m.slice(5, 7)}월 <span aria-hidden>&nbsp;›</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </section>
      <div aria-hidden className="h-6" />
    </>
  );
}

/**
 * 검색 범위 칩 (이동준 MVP 키워드 검색): 전체 산업 + 관심 산업. 101×36, 반경 18, 고른 칩은 검정.
 * 'AI와 자동차를 함께 검색하기'처럼 여러 관심 산업을 한 번에 찾는 게 기본(전체 산업).
 */
export function ScopeChips({ data }: { data: Pick<KeywordFlowData, "industryId" | "query" | "scope" | "industries"> }) {
  const prefs = usePrefs();
  const subscribed = prefs?.subscriptions.map((s) => s.industryId) ?? [];
  const ids = [...new Set([...subscribed, data.industryId, ...(data.scope ? [data.scope] : [])])];
  const chips = [
    { id: null, name: "전체 산업" },
    ...ids.flatMap((id) => data.industries.filter((i) => i.id === id)),
  ];
  return (
    <ul aria-label="검색 범위" className="-mx-5 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {chips.map((c) => {
        const on = (c.id ?? null) === data.scope;
        return (
          <li key={c.id ?? "all"} className="shrink-0">
            <Link
              href={searchHref(data.industryId, data.query, undefined, c.id)}
              aria-current={on ? "true" : undefined}
              replace
              className={cn(
                "flex h-9 min-w-[101px] items-center justify-center rounded-[18px] px-4 t-text font-bold",
                on ? "bg-inverse text-white" : "bg-surface text-ink active:bg-neutral-300",
              )}
            >
              {c.name}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** 기사 줄: 제목 15px 굵게 + ›, 아래 '매체 · 날짜' */
export function ArticleRows({ articles, from, large = false }: { articles: ArticleLite[]; from: string; large?: boolean }) {
  return (
    <ul>
      {articles.map((a) => (
        <li key={a.id} className="border-b border-line">
          <Link
            href={`/articles/${a.id}?from=${encodeURIComponent(from)}`}
            className={cn("flex flex-col active:bg-surface", large ? "pt-[26px] pb-[30px]" : "pt-6 pb-[11px]")}
          >
            <span className="flex items-baseline justify-between gap-3">
              <span className={large ? "t-item-md" : "t-item"}>{a.title}</span>
              <span aria-hidden className="shrink-0 t-item-md text-ink-2">
                ›
              </span>
            </span>
            <span className={cn("text-ink-2", large ? "mt-[17px] t-text" : "mt-[18px] t-small")}>
              {a.publisher}
              <span aria-hidden>&nbsp;&nbsp;&nbsp;·&nbsp;&nbsp;&nbsp;</span>
              {shortDate(a.publishedAt)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

// ───────────── 07-B 키워드 AI 요약 ─────────────

/** 바닥의 '↑ 키워드 전체 흐름 AI 요약' 버튼과 시트 (07-B). 닫으면 보던 달 그대로 */
export function KeywordSummary({ data }: { data: KeywordSummaryData }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  // 근거 기사로 갈 때: 시트를 먼저 닫고, 지금 주소(고른 달 포함)를 돌아올 곳으로 넘긴다
  function openArticle(articleId: string) {
    setOpen(false);
    const from = `${window.location.pathname}${window.location.search}`;
    router.push(`/articles/${articleId}?from=${encodeURIComponent(from)}`);
  }
  return (
    <>
      <div className="sticky above-tabbar z-10 mt-auto bg-paper px-5 pt-2 pb-4">
        <button type="button" onClick={() => setOpen(true)} className={darkButtonClass}>
          <span aria-hidden>↑&nbsp;&nbsp;&nbsp;</span>키워드 전체 흐름 AI 요약
        </button>
      </div>
      <WfSheet open={open} onClose={() => setOpen(false)} title={`${data.query} 전체 요약`} closeText="닫고 검색 결과로 돌아가기">
        <p className="mt-3 t-small text-ink-2">
          {data.scopeName}
          <span aria-hidden>&nbsp;&nbsp;&nbsp;·&nbsp;&nbsp;&nbsp;</span>
          {data.rangeText}
          <span aria-hidden>&nbsp;&nbsp;&nbsp;·&nbsp;&nbsp;&nbsp;</span>
          {data.scopeText}
        </p>
        <Rule className="mt-[19px]" />
        <div className="mt-5 flex flex-col gap-1 t-text">
          {data.lines.map((l, i) => (
            <p key={i}>{l.text}</p>
          ))}
        </div>
        <p className="mt-2 t-tiny text-ink-2">사건마다 정리된 요약을 시간순으로 모았어요. 근거 기사로 확인해 주세요.</p>
        {data.evidence.length > 0 && (
          <>
            <h3 className="mt-5 t-item">근거 기사 {data.evidence.length}건</h3>
            <ul className="mt-[13px] flex flex-col gap-[11px]">
              {data.evidence.map((e) => (
                <li key={e.articleId} className="flex items-baseline gap-4">
                  <span className="w-11 shrink-0 t-text">{shortDate(e.date)}</span>
                  <span className="min-w-0 flex-1 truncate t-text">{e.title}</span>
                  <button
                    type="button"
                    onClick={() => openArticle(e.articleId)}
                    aria-label={`${e.title} 기사 보기`}
                    className="touch-48 shrink-0 t-small font-bold text-ink-2 active:opacity-60"
                  >
                    기사 <span aria-hidden>&nbsp;›</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </WfSheet>
    </>
  );
}
