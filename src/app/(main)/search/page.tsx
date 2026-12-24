import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { PageLoading } from "@/components/layout/PageLoading";
import { TopBar } from "@/components/layout/TopBar";
import { ScreenView } from "@/components/analytics/Analytics";
import { MemberOnly } from "@/components/ui/FlowLogin";
import { DarkButtonLink } from "@/components/wf";
import { SectionTitle } from "@/components/ui";
import { KeywordFlow, KeywordForm, KeywordSummary } from "@/features/search/KeywordViews";
import { Mole } from "@/components/ui/Mole";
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
        <TopBar
          back={{ href: home, label: "키워드 검색" }}
          right={
            <Link href={home} className="touch-48 t-label-md text-ink-3 active:text-ink">
              취소
            </Link>
          }
        />
        <main className="flex flex-1 flex-col px-5 pt-6">
          <KeywordForm
            industryId={industry.id}
            initial=""
            withButton
            scope={scope}
            between={
              /* Figma 07-A: 검색칸 아래 오른쪽에서 손 흔드는 두더지 */
              <div className="mt-3 flex justify-end pr-6">
                <Mole pose="wave" height={77} />
              </div>
            }
          />
          <SectionTitle className="mt-12">검색할 수 있는 내용</SectionTitle>
          <p className="mt-4 rounded-md bg-card p-4 t-body-sm text-ink-2 shadow-default">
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
          r.initialMonth ? (
            <Link href={searchHref(industry.id)} className="touch-48 t-label-md text-ink-3 active:text-ink">
              초기화
            </Link>
          ) : (
            <Link href={home} className="touch-48 t-label-md text-ink-3 active:text-ink">
              취소
            </Link>
          )
        }
      />
      <main className="flex flex-1 flex-col">
        <div className="px-5 pt-6">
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
                summary: r.summary,
              }}
            />
          ) : (
            <div className="pt-4" aria-live="polite">
              {/* 07-G 검색 결과 없음 */}
              <div className="mt-8 flex flex-col items-center rounded-md bg-card p-4 pt-8 text-center shadow-default">
                <p className="t-lead">검색 결과가 없어요</p>
                <p className="mt-3 max-w-[260px] t-body-sm text-ink-2">
                  {scope ? `${industries.find((i) => i.id === scope)?.name} 산업` : "전체 산업"}에서 ‘{q}’와 일치하는 사건이나 기사를 찾지
                  못했어요.
                </p>
                <DarkButtonLink href={searchHref(industry.id, undefined, undefined, scope)} className="mt-8">
                  다른 키워드로 검색하기
                </DarkButtonLink>
                <Link href={home} className="touch-48 mt-4 t-label-md text-ink-3 active:text-ink">
                  {industry.name} 산업 홈으로 돌아가기
                </Link>
              </div>
            </div>
          )}
        </div>
        {r.summary && <KeywordSummary data={r.summary} />}
      </main>
    </MemberOnly>
  );
}
