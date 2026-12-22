import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageLoading } from "@/components/layout/PageLoading";
import { TopBar, headerAsideClass } from "@/components/layout/TopBar";
import { DarkButtonLink, Rule, SearchIconLink } from "@/components/wf";
import { ScreenView } from "@/components/analytics/Analytics";
import { MemberOnly } from "@/components/ui/FlowLogin";
import { eventMonth, PERIOD_END, PERIOD_START } from "@/lib/flow";
import { shortDate } from "@/lib/home";
import { monthParam } from "@/lib/http";
import { getDataset } from "@/services/dataset";
import { getIndustry } from "@/services/repository";

export const metadata: Metadata = { title: "월 기사 모아보기" };

/**
 * 17 n월 기사 모아보기 (와이어프레임 v2): 주요 사건이 없는 달에 산업 전체에서 그달 발행한 기사.
 * 주소: /timeline/month?industry=semiconductor&month=2026-05[&sort=old]
 * '다른 달 선택하기'와 뒤로 가기는 홈의 같은 달 선택 위치로 돌아간다.
 */
export default function MonthArticlesPage({ searchParams }: PageProps<"/timeline/month">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ searchParams }: Pick<PageProps<"/timeline/month">, "searchParams">) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;
  const industry = await getIndustry(one(sp.industry) ?? "semiconductor");
  const month = monthParam(one(sp.month));
  if (!industry || !month || month < PERIOD_START || month > PERIOD_END) notFound();
  const oldFirst = one(sp.sort) === "old";

  const ds = await getDataset();
  const eventCount = ds.events.filter(
    (e) => e.industryId === industry.id && e.status !== "withdrawn" && eventMonth(e) === month,
  ).length;
  const articles = ds.articles
    .filter((a) => a.industryId === industry.id && !a.offTopic && a.publishedAt.slice(0, 7) === month)
    .sort((a, b) => (oldFirst ? -1 : 1) * (b.publishedAt.localeCompare(a.publishedAt) || a.id.localeCompare(b.id)));

  const n = Number(month.slice(5, 7));
  const home = `/timeline?industry=${encodeURIComponent(industry.id)}&month=${month}`;
  const here = `/timeline/month?industry=${encodeURIComponent(industry.id)}&month=${month}${oldFirst ? "&sort=old" : ""}`;
  const sortHref = `/timeline/month?industry=${encodeURIComponent(industry.id)}&month=${month}${oldFirst ? "" : "&sort=old"}`;

  // 산업 흐름 화면이라 회원만 본다 (비회원은 01 + 02 로그인 안내)
  return (
    <MemberOnly next={here}>
      <ScreenView type="month_articles" industryId={industry.id} flowYear={month.slice(0, 4)} />
      <TopBar
        back={{ href: home, label: `${n}월 기사 모아보기` }}
        right={
          <>
            <span className={headerAsideClass}>{month.slice(0, 4)}년</span>
            <SearchIconLink href={`/search?industry=${encodeURIComponent(industry.id)}`} />
          </>
        }
      />
      <main className="flex flex-1 flex-col px-5 pt-8">
        <div className="flex items-baseline justify-between gap-3">
          <h1 className="t-group">
            {industry.name} 산업 기사&nbsp;&nbsp;{articles.length}
          </h1>
          <Link href={sortHref} replace scroll={false} className="touch-48 shrink-0 t-small font-bold text-ink-2 active:opacity-60">
            {oldFirst ? "오래된순" : "최신순"}
            <span aria-hidden>&nbsp;&nbsp;⌄</span>
            <span className="sr-only">, 누르면 {oldFirst ? "최신순" : "오래된순"}으로 바꿔요</span>
          </Link>
        </div>
        {eventCount === 0 && <p className="mt-[22px] t-text text-ink-2">이달에 선정된 주요 뉴스는 없어요.</p>}
        <Rule className="mt-9" />
        {articles.length === 0 ? (
          <p className="py-8 t-text text-ink-2">{n}월에 발행된 기사가 없어요.</p>
        ) : (
          <ul>
            {articles.map((a) => (
              <li key={a.id} className="border-b border-line">
                <Link
                  href={`/articles/${a.id}?from=${encodeURIComponent(here)}`}
                  className="flex flex-col gap-4 pt-[23px] pb-[41px] active:bg-surface"
                >
                  <span className="t-item-lg">
                    {a.title}
                    <span aria-hidden>&nbsp;&nbsp;›</span>
                  </span>
                  <span className="t-text text-ink-2">
                    {a.publisher}
                    <span aria-hidden>&nbsp;&nbsp;·&nbsp;&nbsp;</span>
                    {shortDate(a.publishedAt)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <div aria-hidden className="h-[100px]" />
      </main>
      <div className="fixed inset-x-0 above-tabbar z-20 mx-auto w-full max-w-[393px] bg-paper px-5 pt-2 pb-[26px]">
        <DarkButtonLink href={home}>다른 달 선택하기</DarkButtonLink>
      </div>
    </MemberOnly>
  );
}
