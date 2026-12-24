import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageLoading } from "@/components/layout/PageLoading";
import { TopBar, headerAsideClass } from "@/components/layout/TopBar";
import { ScreenView } from "@/components/analytics/Analytics";
import { MemberOnly } from "@/components/ui/FlowLogin";
import { SectionTitle } from "@/components/ui";
import { ArticleRows, KeywordSummary } from "@/features/search/KeywordViews";
import { searchHref } from "@/lib/keyword";
import { monthParam } from "@/lib/http";
import { getIndustryOrDefault, listIndustries } from "@/services/repository";
import { keywordResult } from "@/services/keyword";

export const metadata: Metadata = { title: "관련 기사 모아보기" };

/**
 * 07-F n월 관련 기사 모아보기 (와이어프레임 v2): 키워드와 맞는 그달 기사.
 * 주소: /search/month?q=자율주행&industry=ai&month=2026-11. 뒤로 가면 키워드별 흐름의 같은 달로.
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
  const industry = await getIndustryOrDefault(one(sp.industry));
  if (!q || !month || !industry) notFound();

  const scope = (await listIndustries()).some((i) => i.id === one(sp.scope)) ? one(sp.scope) : null;
  const r = await keywordResult(q, scope, month);
  const articles = r.articlesByMonth[month] ?? [];
  // 제목·사건명에 검색어가 있는 기사를 먼저, 요약에만 언급된 기사는 아래 묶음으로 (각각 최신순)
  const main = articles.filter((a) => !a.mention);
  const mentioned = articles.filter((a) => a.mention);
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
        <div className="px-5 pt-6">
          <h1 className="t-heading-md">{q}</h1>
          <SectionTitle className="mt-8" aside={main.length > 1 && <span className="t-label-sm text-ink-2">최신순</span>}>
            {n}월 관련 기사 {main.length}건
          </SectionTitle>
          <div className="mt-8">
            {main.length === 0 ? (
              <p className="rounded-md bg-card p-4 t-body-sm text-ink-2 shadow-default">
                {mentioned.length ? `${n}월에는 제목에 ‘${q}’ 들어간 기사가 없어요.` : `${n}월에 ‘${q}’ 관련 기사가 없어요.`}
              </p>
            ) : (
              <ArticleRows articles={main} from={here} large />
            )}
          </div>
          {mentioned.length > 0 && (
            <section aria-labelledby="mentioned-title" className="mt-12">
              <SectionTitle as="h2" id="mentioned-title" aside={mentioned.length > 1 && <span className="t-label-sm text-ink-2">최신순</span>}>
                본문에 언급된 기사 {mentioned.length}건
              </SectionTitle>
              <p className="mt-2 t-body-sm text-ink-2">주제는 다르지만 기사 요약에 ‘{q}’ 언급이 있어요.</p>
              <div className="mt-6">
                <ArticleRows articles={mentioned} from={here} />
              </div>
            </section>
          )}
          <div aria-hidden className="h-6" />
        </div>
        {r.summary && <KeywordSummary data={r.summary} />}
      </main>
    </MemberOnly>
  );
}
