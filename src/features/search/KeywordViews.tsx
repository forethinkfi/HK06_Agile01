"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDragScroll } from "@/components/ui/useDragScroll";
import { WfSheet } from "@/components/WfSheet";
import { darkButtonClass, grayButtonClass } from "@/components/wf";
import { SectionTitle } from "@/components/ui";
import { ChevronUp, Search, X } from "lucide-react";
import { TrackedLink } from "@/components/analytics/Analytics";
import { MonthStrip } from "@/features/timeline/MonthStrip";
import { newsLink } from "@/features/timeline/newsLink";
import { shortDate } from "@/lib/home";
import { searchHref, type KeywordEvidence } from "@/lib/keyword";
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
  /** 사건 id */
  id: string;
  articleId: string | null;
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

/** 눌린 종이 검색칸(320×48) + '지우기 ×'. 제출하면 키워드별 흐름(07)으로 */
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
      {/* v1.15 검색: 52px·흰 배경·그림자, 오른쪽 24px 검색 아이콘 */}
      <div className="flex h-[52px] items-center gap-3 paper-well px-4">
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
          className="h-full min-w-0 flex-1 bg-transparent t-body-md outline-none focus-visible:outline-none placeholder:text-ink-2 [&::-webkit-search-cancel-button]:hidden"
        />
        {value && (
          <button
            type="button"
            onClick={() => setValue("")}
            aria-label="지우기"
            className="touch-48 shrink-0 text-ink-2 active:text-ink"
          >
            <X aria-hidden size={20} strokeWidth={2} />
          </button>
        )}
        <button type="submit" aria-label="검색" className="touch-48 shrink-0 text-ink active:text-action-pressed">
          <Search aria-hidden size={24} strokeWidth={2} />
        </button>
      </div>
      {between}
      {withButton && (
        <>
          <p className="mt-6 t-body-sm text-ink-2">사건명, 기업명 또는 키워드를 입력하세요.</p>
          <button type="submit" disabled={!value.trim()} className={cn(darkButtonClass, "mt-6 disabled:bg-action-disabled disabled:text-ink-3 disabled:shadow-none")}>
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
  industries: { id: string; name: string; hasFlow: boolean }[];
  query: string;
  months: string[];
  initialMonth: string;
  eventsByMonth: Record<string, KeywordEventLite[]>;
  articleCounts: Record<string, number>;
  summary: KeywordSummaryData | null;
}

export function KeywordFlow({ data }: { data: KeywordFlowData }) {
  const [month, setMonth] = useState(data.initialMonth);
  const events = data.eventsByMonth[month] ?? [];
  const articleCount = data.articleCounts[month] ?? 0;
  const n = Number(month.slice(5, 7));
  const year = month.slice(0, 4);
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

  function selectMonth(m: string) {
    setMonth(m);
    // 고른 달을 주소에 남긴다: 기사를 보고 돌아오면 같은 달 (18 '뒤로 가면 선택한 기간과 검색어 유지')
    const url = new URL(window.location.href);
    url.searchParams.set("month", m);
    window.history.replaceState(null, "", url);
  }

  return (
    <>
      <section aria-label="키워드 흐름" className="pt-4">
        <ScopeChips data={data} />
        <div className="mt-4">
          <MonthStrip months={data.months} selected={month} onSelect={selectMonth} variant="keyword" />
        </div>
      </section>

      <section aria-labelledby="keyword-events-title" className="mt-12">
        <SectionTitle
          as="h3"
          id="keyword-events-title"
          aside={events.length > 1 && <span className="t-label-sm text-ink-2">최신순</span>}
        >
          {monthTitle} 주요 뉴스 {events.length}건
        </SectionTitle>
        {events.length === 0 ? (
          <div className="mt-8 rounded-md bg-card p-4 shadow-default">
            <p className="t-heading-section">{monthTitle}에 선정된 주요 뉴스가 없어요.</p>
            <p className="mt-2 t-body-sm text-ink-2">
              {articleCount > 0 ? `‘${data.query}’ 관련 기사는 ${articleCount}건 있어요.` : `‘${data.query}’ 관련 기사도 없어요.`}
            </p>
          </div>
        ) : (
          <ol className="mt-8 flex flex-col gap-3">
            {events.map((e, i) => (
              <li key={e.id}>
                {/* 뉴스 카드 '화이트': 날짜 · 산업, 제목 18/700, 12px 설명 */}
                <TrackedLink {...newsLink(e, here, i, year)} className="flex flex-col gap-2 rounded-md bg-card p-3 shadow-default active:bg-surface">
                  <span className="t-caption text-ink-2">
                    {shortDate(e.date)} · {e.industryName}
                  </span>
                  <span className="t-heading-xs">{e.title}</span>
                  {e.summary && <span className="line-clamp-2 t-caption">{e.summary}</span>}
                </TrackedLink>
              </li>
            ))}
          </ol>
        )}
        {articleCount > 0 && (
          <Link href={monthHref} className={cn(grayButtonClass, "mt-4")}>
            {n}월 관련 기사 모아보기
          </Link>
        )}
      </section>
      <div aria-hidden className="h-6" />
    </>
  );
}

/**
 * 검색 범위 칩 (이동준 MVP 키워드 검색): 전체 산업 + 흐름이 있는 산업·관심 산업. 높이 36, 모서리 4, 고른 칩은 차콜.
 * 'AI와 자동차를 함께 검색하기'처럼 여러 관심 산업을 한 번에 찾는 게 기본(전체 산업).
 */
export function ScopeChips({ data }: { data: Pick<KeywordFlowData, "industryId" | "query" | "scope" | "industries"> }) {
  const prefs = usePrefs();
  const subscribed = prefs?.subscriptions.map((s) => s.industryId) ?? [];
  // 흐름이 있는 산업은 관심 산업이 아니어도 견줘 볼 수 있게 함께 둔다 (07-H AI ↔ 07-I 자동차)
  const withFlow = data.industries.filter((i) => i.hasFlow).map((i) => i.id);
  const ids = [...new Set([...withFlow, ...subscribed, data.industryId, ...(data.scope ? [data.scope] : [])])];
  const chips = [
    { id: null, name: "전체 산업" },
    ...ids.flatMap((id) => data.industries.filter((i) => i.id === id)),
  ];
  const drag = useDragScroll<HTMLUListElement>();
  return (
    <ul aria-label="검색 범위" {...drag} className="-mx-5 flex gap-2 overflow-x-auto px-5 select-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {chips.map((c) => {
        const on = (c.id ?? null) === data.scope;
        return (
          <li key={c.id ?? "all"} className="shrink-0">
            <Link
              href={searchHref(data.industryId, data.query, undefined, c.id)}
              aria-current={on ? "true" : undefined}
              replace
              className={cn(
                // v1.15 칩: 모서리 4, 고른 칩은 차콜·종이색 14 Medium, 나머지는 흰색·차콜 14 Regular
                "touch-48 flex h-9 min-w-[72px] items-center justify-center rounded-sm px-3",
                on ? "bg-inverse t-label-md text-paper" : "bg-card t-body-sm text-ink shadow-default active:bg-surface",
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

/** 기사 줄: v1.15 뉴스카드 (제목, 오른쪽 정렬 '매체 · 날짜') */
export function ArticleRows({ articles, from, large = false }: { articles: ArticleLite[]; from: string; large?: boolean }) {
  return (
    <ul className="flex flex-col gap-3">
      {articles.map((a) => (
        <li key={a.id}>
          <Link
            href={`/articles/${a.id}?from=${encodeURIComponent(from)}`}
            className="flex flex-col gap-2 p-4 paper-card"
          >
            {/* 뉴스카드: 제목 18/700, 오른쪽 정렬 '매체명 · 발행일' */}
            <span className={large ? "t-heading-xs" : "t-heading-section"}>{a.title}</span>
            <span className="self-end t-meta text-ink-3">
              {a.publisher} · {shortDate(a.publishedAt)}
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
      <div className="sticky above-tabbar z-10 mt-auto bg-paper px-5 pt-2 pb-5">
        <button type="button" onClick={() => setOpen(true)} className={darkButtonClass}>
          <ChevronUp aria-hidden size={24} strokeWidth={2} />
          키워드 전체 흐름 AI 요약
        </button>
      </div>
      <WfSheet open={open} onClose={() => setOpen(false)} title={`${data.query} 전체 요약`} closeText="닫고 검색 결과로 돌아가기">
        <p className="mt-3 t-meta text-ink-2">
          {data.scopeName} · {data.rangeText} · {data.scopeText}
        </p>
        <div className="mt-4 flex flex-col gap-1 rounded-md bg-paper p-3 t-body-sm">
          {data.lines.map((l, i) => (
            <p key={i}>{l.text}</p>
          ))}
        </div>
        <p className="mt-2 t-tiny text-ink-2">사건마다 정리된 요약을 시간순으로 모았어요. 근거 기사로 확인해 주세요.</p>
        {data.evidence.length > 0 && (
          <>
            <SectionTitle as="h3" className="mt-6">
              근거 기사 {data.evidence.length}건
            </SectionTitle>
            <ul className="mt-4 flex flex-col gap-3">
              {data.evidence.map((e) => (
                <li key={e.articleId} className="flex flex-col gap-1 rounded-md bg-paper p-3">
                  <span className="flex items-center justify-between gap-3">
                    <span className="t-caption text-ink-2">{shortDate(e.date)}</span>
                    <button
                      type="button"
                      onClick={() => openArticle(e.articleId)}
                      aria-label={`${e.title} 기사 보기`}
                      className="touch-48 shrink-0 t-caption text-link active:text-link-pressed"
                    >
                      기사 보러 가기
                    </button>
                  </span>
                  <span className="line-clamp-2 t-label-md">{e.title}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </WfSheet>
    </>
  );
}
