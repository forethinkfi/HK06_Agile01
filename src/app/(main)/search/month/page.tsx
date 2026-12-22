import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageLoading } from "@/components/layout/PageLoading";
import { TopBar, headerAsideClass } from "@/components/layout/TopBar";
import { ScreenView } from "@/components/analytics/Analytics";
import { MemberOnly } from "@/components/ui/FlowLogin";
import { Rule } from "@/components/wf";
import { ArticleRows, KeywordSummary } from "@/features/search/KeywordViews";
import { searchHref } from "@/lib/keyword";
import { monthParam } from "@/lib/http";
import { getIndustry, listIndustries } from "@/services/repository";
import { keywordResult } from "@/services/keyword";

export const metadata: Metadata = { title: "관련 기사 모아보기" };

/**
 * 07-F n월 관련 기사 모아보기 (와이어프레임 v2): 키워드와 맞는 그달 기사.
 * 주소: /search/month?q=HBM&industry=semiconductor&month=2026-11. 뒤로 가면 키워드별 흐름의 같은 달로.
 */
export default function KeywordMonthPage({ searchParams }: PageProps<"/search/month">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ searchParams }: Pick<PageProps<"/search/month">, "searchParams">) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const q = one(sp.q).trim().slice(0, 50);
  const month = monthParam(one(sp.month) || null);
  const industry = await getIndustry(one(sp.industry) || "semiconductor");
  if (!q || !month || !industry) notFound();

  const scope = (await listIndustries()).some((i) => i.id === one(sp.scope)) ? one(sp.scope) : null;
  const r = await keywordResult(q, scope, month);
  const articles = r.articlesByMonth[month] ?? [];
  const n = Number(month.slice(5, 7));
  const back = searchHref(industry.id, q, month, scope);
  const here = `/search/month?${new URLSearchParams({ q, industry: industry.id, ...(scope ? { scope } : {}), month }).toString()}`;

  return (
    <MemberOnly next={here}>
      <ScreenView type="search" industryId={industry.id} />
      <TopBar
        back={{ href: back, label: "관련 기사 모아보기" }}
        right={<span className={headerAsideClass}>{`${month.slice(0, 4)}년 ${n}월`}</span>}
      />
      <main className="flex flex-1 flex-col">
        <div className="px-5 pt-[30px]">
          <h1 className="text-[23px] leading-[34px] font-bold tracking-[-0.02em]">{q}</h1>
          <div className="mt-[30px] flex items-baseline justify-between gap-3 pb-4">
            <h2 className="t-item-lg">
              {n}월 관련 기사&nbsp;&nbsp;{articles.length}건
            </h2>
            {articles.length > 1 && <span className="t-small font-bold text-ink-2">최신순</span>}
          </div>
          <Rule />
          {articles.length === 0 ? (
            <p className="py-8 t-text text-ink-2">{n}월에 ‘{q}’ 관련 기사가 없어요.</p>
          ) : (
            <ArticleRows articles={articles} from={here} large />
          )}
          <div aria-hidden className="h-6" />
        </div>
        {r.summary && <KeywordSummary data={r.summary} />}
      </main>
    </MemberOnly>
  );
}
