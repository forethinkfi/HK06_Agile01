import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { PageLoading } from "@/components/layout/PageLoading";
import { ChevronLeft } from "lucide-react";
import { ScreenView } from "@/components/analytics/Analytics";
import { MemberOnly } from "@/components/ui/FlowLogin";
import { ButtonLink, Divider } from "@/components/ui";
import { KeywordEmptyTop, KeywordFlow, KeywordInput } from "@/features/search/KeywordViews";
import { IndustrySwitcher } from "@/features/timeline/IndustryHome";
import type { Industry } from "@/types/domain";
import { periodMonths } from "@/lib/flow";
import { searchHref } from "@/lib/keyword";
import { monthParam } from "@/lib/http";
import { getIndustryOrDefault, listIndustries } from "@/services/repository";
import { keywordResult } from "@/services/keyword";

export const metadata: Metadata = { title: "키워드 검색" };

/**
 * 07-A 키워드 입력 · 07 키워드별 흐름 (와이어프레임 v2).
 * 주소: /search?industry=ai[&q=자율주행&month=2026-11]. q 가 없으면 입력 화면.
 * 산업 홈 검색창이나 화면 위 돋보기에서 들어온다. 산업 흐름 화면이라 회원 전용.
 */
export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ searchParams }: Pick<PageProps<"/search">, "searchParams">) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const q = one(sp.q).trim().slice(0, 50);
  const industry = await getIndustryOrDefault(one(sp.industry));
  if (!industry) return null;
  const home = `/timeline?industry=${encodeURIComponent(industry.id)}`;
  // 검색 범위: 주소에 scope(산업)가 있으면 그 산업만, 없으면 전체 산업 (이동준 MVP 'AI와 모빌리티를 함께 검색하기')
  const industries = await listIndustries();
  const scope = industries.some((i) => i.id === one(sp.scope)) ? one(sp.scope) : null;
  const here = searchHref(industry.id, q || undefined, undefined, scope);
  const chipData = { industryId: industry.id, query: q, scope, industries: industries.map((i) => ({ id: i.id, name: i.name, hasFlow: i.hasFlow })) };

  if (!q) {
    return (
      <MemberOnly next={here}>
        <ScreenView type="search" industryId={industry.id} />
        {/* v1.22 07-A·07-C: 헤더는 뒤로(산업 홈) + 산업 이름 드롭다운. 산업을 바꾸면 검색 화면 그대로 산업만 바뀐다 */}
        <SearchHeader home={home} industries={industries} current={industry} keep={{ ...(scope ? { scope } : {}) }} />
        <main className="flex flex-1 flex-col px-5 pt-6 pb-[84px]">
          <KeywordInput industryId={industry.id} scope={scope} industries={chipData.industries} months={periodMonths()} />
        </main>
      </MemberOnly>
    );
  }

  const r = await keywordResult(q, scope, monthParam(one(sp.month) || null) ?? null);
  // 로그인 후 돌아올 주소: 보던 달·범위까지
  const resultHere = searchHref(industry.id, q, r.initialMonth ?? undefined, scope);

  return (
    <MemberOnly next={resultHere}>
      <ScreenView type="search" industryId={industry.id} />
      <SearchHeader
        home={home}
        industries={industries}
        current={industry}
        keep={{ q, ...(scope ? { scope } : {}), ...(r.initialMonth ? { month: r.initialMonth } : {}) }}
      />
      <main className="flex flex-1 flex-col px-5 pt-6 pb-[84px]">
        {r.initialMonth ? (
          /* 검색어·산업이 바뀌면 고른 달·펼침을 새로 시작한다 */
          <KeywordFlow
            key={`${industry.id}:${scope ?? "all"}:${q}`}
            data={{
              ...chipData,
              months: r.months,
              initialMonth: r.initialMonth,
              eventsByMonth: r.eventsByMonth,
              articleCounts: r.articleCounts,
              summary: r.summary,
            }}
          />
        ) : (
          /* 07-G 검색 결과 없음 */
          <div className="flex flex-col gap-8">
            <KeywordEmptyTop industryId={industry.id} query={q} scope={scope} industries={chipData.industries} />
            <section aria-live="polite" className="flex flex-col gap-4">
              <Divider />
              <h2 className="t-heading-sm text-ink">검색 결과가 없어요!</h2>
              <p className="t-body-sm text-ink-2">
                {scope ? `${industries.find((i) => i.id === scope)?.name} 산업` : "전체 산업"}에서 ‘{q}’와 일치하는 사건이나 기사를 찾지 못했어요.
              </p>
              <ButtonLink variant="cta" href={searchHref(industry.id, undefined, undefined, scope)}>
                다른 키워드로 검색하기
              </ButtonLink>
              <Link href={home} className="touch-48 self-center t-label-md text-ink-3 active:text-ink">
                {industry.name} 산업 홈으로 돌아가기
              </Link>
            </section>
          </div>
        )}
      </main>
    </MemberOnly>
  );
}

/** 07-A·07-C 헤더: 왼쪽 뒤로(산업 홈), 가운데 산업 드롭다운 */
function SearchHeader({
  home,
  industries,
  current,
  keep,
}: {
  home: string;
  industries: Industry[];
  current: Industry;
  keep: Record<string, string>;
}) {
  return (
    <header className="app-header torn-top">
      <Link href={home} aria-label="뒤로 가기" className="touch-48 flex shrink-0 items-center text-ink active:text-action-pressed">
        <ChevronLeft aria-hidden size={24} strokeWidth={2} />
      </Link>
      <IndustrySwitcher industries={industries.filter((i) => i.hasFlow)} current={current} withAll={false} target={{ path: "/search", keep }} />
    </header>
  );
}
