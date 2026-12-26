import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageLoading } from "@/components/layout/PageLoading";
import { TopBar } from "@/components/layout/TopBar";
import { ScreenView } from "@/components/analytics/Analytics";
import { MemberOnly } from "@/components/ui/FlowLogin";
import { Divider, TitleText } from "@/components/ui";
import { ArticleRows, KeywordForm, KeywordSummary, LatestFirst } from "@/features/search/KeywordViews";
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
  // 제목·사건명에 검색어가 있는 기사만 보여 준다. 요약에만 언급된 기사 묶음은 Figma 07-F 에 없어 뺐다 (오너 결정 2026-12-24)
  const main = articles.filter((a) => !a.mention);
  const n = Number(month.slice(5, 7));
  const back = searchHref(industry.id, q, month, scope);
  const here = `/search/month?${new URLSearchParams({ q, industry: industry.id, ...(scope ? { scope } : {}), month }).toString()}`;

  return (
    <MemberOnly next={here}>
      <ScreenView type="search" industryId={industry.id} />
      <TopBar back={{ href: back, label: "관련 기사 모아보기" }} />
      <main className="flex flex-1 flex-col">
        {/* Figma 07-F: 검색칸 · (64) · [구분선 · 제목 두 줄 + 최신순 · 기사 카드] (간격 16) */}
        <div className="flex flex-col gap-8 px-5 pt-6">
          <KeywordForm key={q} industryId={industry.id} initial={q} scope={scope} />
          <section aria-labelledby="month-articles-title" className="flex flex-col gap-4">
            <Divider />
            <TitleText as="h2" id="month-articles-title" aside={main.length > 0 && <LatestFirst />}>
              {`${month.slice(0, 4)}년 ${n}월 관련`}
              <br />
              {main.length}건의 뉴스가 발견되었어요
            </TitleText>
            {main.length === 0 ? (
              <p className="t-body-sm text-ink-2">
                {`${n}월에 ‘${q}’ 관련 기사가 없어요.`}
              </p>
            ) : (
              <ArticleRows articles={main} from={here} />
            )}
          </section>
          <div aria-hidden className={r.summary ? "h-24" : "h-6"} />
        </div>
        {r.summary && <KeywordSummary data={r.summary} />}
      </main>
    </MemberOnly>
  );
}
