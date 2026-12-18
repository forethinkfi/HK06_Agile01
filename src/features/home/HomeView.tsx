"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarSearch, ChevronRight } from "lucide-react";
import { AiBadge, Divider, Dropdown, Notice, SectionTitle, sectionActionClass } from "@/components/ui";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { PageLoading } from "@/components/layout/PageLoading";
import { HomeSearch } from "./HomeSearch";
import { ScreenView, TrackedLink } from "@/components/analytics/Analytics";
import { ArticleCard } from "@/components/ArticleCard";
import { cn } from "@/lib/utils";
import { formatDate, yearMonthLabel } from "@/lib/flow";
import { setCurrentIndustry, usePrefs } from "@/store/prefs";
import { useSession } from "@/store/session";
import type { Article, Highlight, Industry } from "@/types/domain";

export interface HomeData {
  industries: Industry[];
  highlights: Record<string, Highlight[]>;
  /** 산업별 월별 흐름 요약: 첫 달, 마지막 달, 사건 수 */
  flowSummary: Record<string, { first: string; last: string; count: number } | null>;
  recentNews: { industry: Industry; articles: Article[] }[];
  /** 산업별 최신 기사 (발행일 최신순) */
  latestNews: Record<string, Article[]>;
}

export function HomeView({ data }: { data: HomeData }) {
  const session = useSession();
  const prefs = usePrefs();
  const router = useRouter();

  // 로그인도 둘러보기도 하지 않았으면 01 로그인으로
  useEffect(() => {
    if (session === null) router.replace("/login");
  }, [session, router]);

  if (session === undefined || prefs === undefined || session === null) return <PageLoading />;

  const current = data.industries.find((i) => i.id === prefs.currentIndustry) ?? null;
  const subscribed = new Set(prefs.subscriptions.map((s) => s.industryId));

  return (
    <>
      <ScreenView type="home" industryId={current?.id} />
      <header className="app-header">
        <h1 className="t-heading-md">{current ? `${current.name} 주요 흐름` : "산업별 최근 주요 뉴스"}</h1>
        <Link href="/onboarding" className="touch-48 shrink-0 t-label-md text-link active:opacity-70">
          관심 설정
        </Link>
      </header>
      {/* 헤더 아래 첫 요소까지 24px (셸 간격 12 + 본문 상단 12), 본문 구역 사이 32px */}
      <main className="flex flex-1 flex-col gap-8 px-5 pt-6">
        {/* 검색 결과는 다른 화면으로 넘어가지 않고 이 자리에 보여준다 */}
        <HomeSearch
          key={current?.id ?? "all"}
          industryId={current?.id ?? null}
          industryName={current?.name ?? "전체 산업"}
          leading={<IndustryDropdown industries={data.industries} current={current} subscribed={subscribed} />}
        >
          {current ? <IndustryHome industry={current} data={data} /> : <AllIndustriesHome data={data} />}
        </HomeSearch>
      </main>
    </>
  );
}

/** 산업 선택 드롭다운 (353×52). 누르면 바텀시트에서 산업을 바꾼다 */
function IndustryDropdown({
  industries,
  current,
  subscribed,
}: {
  industries: Industry[];
  current: Industry | null;
  subscribed: Set<string>;
}) {
  const [open, setOpen] = useState(false);
  const options = [...industries].sort((a, b) => Number(subscribed.has(b.id)) - Number(subscribed.has(a.id)));
  return (
    <>
      <Dropdown label="산업 선택" value={current?.name ?? "전체 산업"} onClick={() => setOpen(true)} />
      <BottomSheet open={open} onClose={() => setOpen(false)} title="산업 바꾸기">
        <ul className="flex flex-col">
          {[{ id: null, name: "전체 산업" } as const, ...options].map((o) => {
            const active = (current?.id ?? null) === o.id;
            return (
              <li key={o.id ?? "all"}>
                <button
                  type="button"
                  aria-current={active}
                  onClick={() => {
                    setCurrentIndustry(o.id);
                    setOpen(false);
                  }}
                  className={cn(
                    "flex h-12 w-full items-center justify-between rounded-md px-3 t-label-lg active:bg-neutral-200",
                    active && "bg-neutral-200",
                  )}
                >
                  <span>
                    {active && <span aria-hidden>✓ </span>}
                    {o.name}
                  </span>
                  {o.id && subscribed.has(o.id) && <span className="t-label-sm text-ink-3">관심 산업</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </BottomSheet>
    </>
  );
}

/** 03 홈 · 산업 흐름 */
function IndustryHome({ industry, data }: { industry: Industry; data: HomeData }) {
  const highlights = data.highlights[industry.id] ?? [];
  const flow = data.flowSummary[industry.id];
  const news = data.recentNews.find((n) => n.industry.id === industry.id)?.articles ?? [];
  const latest = data.latestNews[industry.id] ?? [];

  if (!industry.hasFlow || !flow) {
    return (
      <>
        <Notice>{industry.name} 산업의 월별 흐름은 아직 준비 중이에요.</Notice>
        {news.length > 0 && (
          <section className="flex flex-col gap-4">
            <SectionTitle>{industry.name} 최근 주요 뉴스</SectionTitle>
            <NewsList articles={news} />
          </section>
        )}
      </>
    );
  }

  return (
    <>
      {highlights.length > 0 && (
        <section className="flex flex-col gap-4" aria-labelledby="highlights-title">
          <SectionTitle id="highlights-title" aside={highlights.some((h) => h.aiSummary) ? <AiBadge /> : undefined}>
            가장 큰 변화
          </SectionTitle>
          <ol className="flex flex-col gap-3">
            {highlights.map((h) => (
              <li key={h.eventId} className="flex items-stretch bg-surface shadow-default">
                <TrackedLink
                  href={`/events/${h.eventId}`}
                  select={{ kind: "event", id: h.eventId, origin: "highlights" }}
                  className="flex min-w-0 flex-1 flex-col gap-2 py-4 pl-4 active:opacity-70"
                >
                  <span className="t-meta text-ink-3">{h.date}</span>
                  <span className="t-heading-xs">
                    <span className="hl-underline">{h.title}</span>
                  </span>
                  <span className="t-body-sm text-ink-2">{h.summary}</span>
                </TrackedLink>
                <TrackedLink
                  href={`/events/${h.eventId}?tab=month`}
                  select={{ kind: "event", id: h.eventId, origin: "highlights" }}
                  className="flex shrink-0 items-center gap-0.5 px-3 t-label-md text-link active:opacity-70"
                  aria-label={`${h.title} 기사 보기`}
                >
                  기사 <ChevronRight aria-hidden size={16} />
                </TrackedLink>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="flex flex-col gap-4" aria-labelledby="monthly-title">
        <SectionTitle
          id="monthly-title"
          aside={
            <Link href={`/timeline?industry=${industry.id}`} className={sectionActionClass}>
              월별 흐름 <CalendarSearch aria-hidden size={24} />
            </Link>
          }
        >
          월별 주요 사건
        </SectionTitle>
        {/* 소제목 슬롯 · 배경 O: 흰 표면, 반경 8, 패딩 16 */}
        <p className="rounded-md bg-surface p-4 t-body-sm text-ink-2">
          {yearMonthLabel(flow.first)}부터 {yearMonthLabel(flow.last)}까지 {industry.name} 산업의 큰 사건{" "}
          <span className="t-label-md text-link">{flow.count}개</span>를 달별로 모았어요. 사건을 누르면 사건 흐름과 근거
          기사를 볼 수 있어요.
        </p>
      </section>

      {latest.length > 0 && (
        <section className="flex flex-col gap-4" aria-labelledby="latest-title">
          <SectionTitle id="latest-title">{industry.name} 최신 뉴스</SectionTitle>
          <ul className="flex flex-col gap-3">
            {latest.map((a) => (
              <li key={a.id}>
                <ArticleCard article={a} from="/home" showLabel={false} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

/**
 * 03-0 홈 · 전체 산업 (v1.7 §07): 산업마다 소제목 슬롯(배경 X).
 * 코발트 표식 + 산업명, 흐름이 있는 산업은 오른쪽에 '월별 흐름' + calendar-search.
 * 흐름이 없는 산업 구역 앞에는 1px 내용 구분선을 둔다.
 */
function AllIndustriesHome({ data }: { data: HomeData }) {
  const groups = data.recentNews.filter((n) => n.articles.length > 0);
  const firstNoFlow = groups.findIndex((g) => !g.industry.hasFlow);
  return (
    <>
      {groups.map(({ industry, articles }, i) => (
        <section key={industry.id} className="flex flex-col gap-4" aria-labelledby={`industry-${industry.id}`}>
          {i === firstNoFlow && i > 0 && <Divider className="-mt-4 mb-4" />}
          <SectionTitle
            id={`industry-${industry.id}`}
            aside={
              industry.hasFlow ? (
                <button type="button" onClick={() => setCurrentIndustry(industry.id)} className={sectionActionClass}>
                  월별 흐름 <CalendarSearch aria-hidden size={24} />
                </button>
              ) : undefined
            }
          >
            {industry.name}
          </SectionTitle>
          <NewsList articles={articles} />
        </section>
      ))}
    </>
  );
}

/** 산업별 뉴스 카드: 흰 직각, 패딩 16, 제목과 메타 사이 8, 메타는 오른쪽 정렬 '매체명 · 발행일' */
function NewsList({ articles }: { articles: Article[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {articles.map((a) => (
        <li key={a.id}>
          <Link href={`/articles/${a.id}`} className="flex flex-col gap-2 bg-surface p-4 shadow-default active:opacity-70">
            <span className="t-heading-xs">{a.title}</span>
            <span className="text-right t-meta text-ink-3">
              {a.publisher} · {formatDate(a.publishedAt)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
