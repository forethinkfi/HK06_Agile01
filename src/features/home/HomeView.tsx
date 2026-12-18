"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bookmark, ChevronDown, ChevronRight, SlidersHorizontal } from "lucide-react";
import { AiBadge, ButtonLink, Notice, SectionTitle } from "@/components/ui";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { PageLoading } from "@/components/layout/PageLoading";
import { HomeSearch } from "./HomeSearch";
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
      <HomeHeader industries={data.industries} current={current} subscribed={subscribed} />
      <main className="flex flex-1 flex-col gap-8 px-5 pt-2 pb-12">
        {/* 검색 결과는 다른 화면으로 넘어가지 않고 이 자리에 보여준다 */}
        <HomeSearch key={current?.id ?? "all"} industryId={current?.id ?? null} industryName={current?.name ?? "전체 산업"}>
          {current ? <IndustryHome industry={current} data={data} /> : <AllIndustriesHome data={data} />}
        </HomeSearch>
      </main>
    </>
  );
}

function HomeHeader({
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
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between bg-paper/95 px-2 backdrop-blur">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-12 items-center gap-1 rounded-md px-3 t-heading-xs active:bg-neutral-200"
        aria-haspopup="dialog"
      >
        {current?.name ?? "전체 산업"}
        <ChevronDown aria-hidden size={20} />
        <span className="sr-only">산업 바꾸기</span>
      </button>
      <nav className="flex items-center" aria-label="바로가기">
        <Link href="/onboarding" className="flex size-12 items-center justify-center rounded-md active:bg-neutral-200" aria-label="관심 설정">
          <SlidersHorizontal aria-hidden size={20} />
        </Link>
        <Link href="/library" className="flex size-12 items-center justify-center rounded-md active:bg-neutral-200" aria-label="보관함">
          <Bookmark aria-hidden size={20} />
        </Link>
      </nav>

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
    </header>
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
          <section className="flex flex-col gap-3">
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
        <section className="flex flex-col gap-3" aria-labelledby="highlights-title">
          <SectionTitle aside={highlights.some((h) => h.aiSummary) ? <AiBadge /> : undefined}>
            <span id="highlights-title">가장 큰 변화</span>
          </SectionTitle>
          <ol className="flex flex-col gap-2">
            {highlights.map((h) => (
              <li key={h.eventId} className="flex items-stretch rounded-md bg-surface shadow-default">
                <Link href={`/events/${h.eventId}`} className="flex min-w-0 flex-1 gap-3 py-4 pl-4 active:opacity-70">
                  <span className="mt-0.5 h-6 shrink-0 self-start rounded-sm bg-highlight px-1.5 t-label-sm leading-6 text-ink">{h.date}</span>
                  <span className="flex min-w-0 flex-col">
                    <span className="t-label-lg">{h.title}</span>
                    <span className="t-body-sm text-ink-2">{h.summary}</span>
                  </span>
                </Link>
                <Link
                  href={`/events/${h.eventId}?tab=month`}
                  className="flex shrink-0 items-center px-3 t-label-md text-link active:bg-neutral-200"
                  aria-label={`${h.title} 기사 보기`}
                >
                  기사 <ChevronRight aria-hidden size={16} />
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="flex flex-col gap-3 rounded-lg bg-inverse p-5 text-white">
        <h2 className="t-heading-section">월별 주요 사건</h2>
        <p className="t-body-sm text-white/80">
          {yearMonthLabel(flow.first)}부터 {yearMonthLabel(flow.last)}까지 {industry.name} 산업의 큰 사건 {flow.count}개를
          달별로 모았어요. 사건을 누르면 사건 흐름과 근거 기사를 볼 수 있어요.
        </p>
        <ButtonLink
          href={`/timeline?industry=${industry.id}`}
          variant="secondary"
          className="mt-1"
        >
          월별 주요 사건 보기 <ChevronRight aria-hidden size={20} />
        </ButtonLink>
      </section>

      {latest.length > 0 && (
        <section className="flex flex-col gap-3" aria-labelledby="latest-title">
          <SectionTitle>
            <span id="latest-title">{industry.name} 최신 뉴스</span>
          </SectionTitle>
          <ul className="flex flex-col gap-px">
            {latest.map((a) => (
              <li key={a.id}>
                <ArticleCard article={a} from="/" showLabel={false} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

/** 03-0 홈 · 전체 산업 (관심 산업 없음) */
function AllIndustriesHome({ data }: { data: HomeData }) {
  return (
    <>
      <section className="flex flex-col gap-3 rounded-lg bg-highlight-soft p-5">
        <p className="t-body-md">관심 산업을 고르면 산업별 흐름과 새 사건 알림을 받을 수 있어요.</p>
        <ButtonLink href="/onboarding" size="md" className="self-start">
          관심 산업 고르기 <ChevronRight aria-hidden size={18} />
        </ButtonLink>
      </section>

      <section className="flex flex-col gap-3">
        <SectionTitle>산업별 최근 주요 뉴스</SectionTitle>
        <p className="-mt-2 t-body-sm text-ink-2">여러 산업의 최근 기사를 모았어요.</p>
        {data.recentNews
          .filter((n) => n.articles.length > 0)
          .map(({ industry, articles }) => (
            <div key={industry.id} className="flex flex-col gap-2">
              <div className="flex h-12 items-center justify-between">
                <h3 className="t-label-lg">{industry.name}</h3>
                {industry.hasFlow && (
                  <button
                    type="button"
                    onClick={() => setCurrentIndustry(industry.id)}
                    className="flex h-12 items-center t-label-md text-link"
                  >
                    월별 흐름 보기 <ChevronRight aria-hidden size={16} />
                  </button>
                )}
              </div>
              <NewsList articles={articles} />
            </div>
          ))}
      </section>
    </>
  );
}

function NewsList({ articles }: { articles: Article[] }) {
  return (
    <ul className="flex flex-col gap-px">
      {articles.map((a) => (
        <li key={a.id}>
          <Link href={`/articles/${a.id}`} className="flex flex-col gap-1 bg-surface p-4 active:opacity-70">
            <span className="t-label-md">{a.title}</span>
            <span className="t-meta text-ink-3">
              {a.publisher} · {formatDate(a.publishedAt)} · {a.url ? "원문 ↗" : "원문 링크 준비 중"}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
