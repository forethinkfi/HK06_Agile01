import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { PageLoading } from "@/components/layout/PageLoading";
import { TopBar, headerAsideClass } from "@/components/layout/TopBar";
import { ScreenView } from "@/components/analytics/Analytics";
import { MemberOnly } from "@/components/ui/FlowLogin";
import { Rule } from "@/components/wf";
import { KeywordFlow, KeywordForm, KeywordSummary, ScopeChips } from "@/features/search/KeywordViews";
import { searchHref } from "@/lib/keyword";
import { monthParam } from "@/lib/http";
import { getIndustry, listIndustries } from "@/services/repository";
import { keywordResult } from "@/services/keyword";

export const metadata: Metadata = { title: "키워드 검색" };

/**
 * 07-A 키워드 입력 · 07 키워드별 흐름 (와이어프레임 v2).
 * 주소: /search?industry=semiconductor[&q=HBM&month=2026-11]. q 가 없으면 입력 화면.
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
  const industry = (await getIndustry(one(sp.industry) || "semiconductor")) ?? (await getIndustry("semiconductor"));
  if (!industry) return null;
  const home = `/timeline?industry=${encodeURIComponent(industry.id)}`;
  // 검색 범위: 주소에 scope(산업)가 있으면 그 산업만, 없으면 전체 산업 (이동준 MVP 'AI와 자동차를 함께 검색하기')
  const industries = await listIndustries();
  const scope = industries.some((i) => i.id === one(sp.scope)) ? one(sp.scope) : null;
  const here = searchHref(industry.id, q || undefined, undefined, scope);
  const chipData = { industryId: industry.id, query: q, scope, industries: industries.map((i) => ({ id: i.id, name: i.name })) };

  if (!q) {
    return (
      <MemberOnly next={here}>
        <ScreenView type="search" industryId={industry.id} />
        <TopBar
          back={{ href: home, label: "키워드 검색" }}
          right={
            <Link href={home} className={`touch-48 ${headerAsideClass} active:opacity-60`}>
              취소
            </Link>
          }
        />
        <main className="flex flex-1 flex-col px-5 pt-[21px]">
          <KeywordForm
            industryId={industry.id}
            initial=""
            withButton
            scope={scope}
            between={
              <div className="mt-[17px]">
                <ScopeChips data={chipData} />
              </div>
            }
          />
          <h2 className="mt-[55px] pb-4 t-item-lg">검색할 수 있는 내용</h2>
          <Rule />
          <p className="mt-[27px] t-text text-ink-2">
            사건명, 기업명, 키워드로 검색하면
            <br />
            월별 주요 사건과 관련 기사를 함께 볼 수 있어요.
          </p>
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
      <TopBar
        back={{ href: home, label: "키워드 검색" }}
        right={
          <Link href={searchHref(industry.id)} className={`touch-48 ${headerAsideClass} active:opacity-60`}>
            초기화
          </Link>
        }
      />
      <main className="flex flex-1 flex-col">
        <div className="px-5 pt-[19px]">
          <KeywordForm key={q} industryId={industry.id} initial={q} withButton={false} scope={scope} />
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
                articlesByMonth: r.articlesByMonth,
                summary: r.summary,
              }}
            />
          ) : (
            <div className="pt-[19px]" aria-live="polite">
              <ScopeChips data={chipData} />
              <div className="pt-10" />
              <p className="t-item-md">‘{q}’와 맞는 사건과 기사가 없어요.</p>
              <p className="mt-3 t-text text-ink-2">
                {scope ? "전체 산업으로 넓히거나 " : ""}다른 사건명이나 기업명으로 찾아보세요.
              </p>
            </div>
          )}
        </div>
        {r.summary && <KeywordSummary data={r.summary} />}
      </main>
    </MemberOnly>
  );
}
