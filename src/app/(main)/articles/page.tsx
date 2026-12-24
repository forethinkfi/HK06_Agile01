import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { PageLoading } from "@/components/layout/PageLoading";
import { TopBar } from "@/components/layout/TopBar";
import { FlowEntryLink } from "@/components/FlowEntryLink";
import { grayButtonClass } from "@/components/wf";
import { Notice, SectionTitle } from "@/components/ui";
import { shortDate } from "@/lib/home";
import { getArticleList, getIndustryOrDefault } from "@/services/repository";
import { ScreenView } from "@/components/analytics/Analytics";
import { Mole } from "@/components/ui/Mole";

export const metadata: Metadata = { title: "전체 기사" };

const PAGE = 30;

/**
 * 01 전체 기사 (와이어프레임 v2): 로그인 없이 읽는 첫 화면. 편집자 검토 전 최신 기사를 최신순으로.
 * '산업 흐름 보기'·'관심 산업 선택'은 로그인을 확인한다(02). 기사 제목 → 18 기사 상세.
 */
export default function ArticlesPage({ searchParams }: PageProps<"/articles">) {
  return (
    <>
      <ScreenView type="articles" />
      <Suspense fallback={<PageLoading />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Content({ searchParams }: Pick<PageProps<"/articles">, "searchParams">) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const industry = await getIndustryOrDefault(one(sp.industry));
  if (!industry) return <Notice>산업 정보를 불러오지 못했어요.</Notice>;
  const n = Math.min(Math.max(Number(one(sp.n)) || PAGE, PAGE), 3000);
  const { articles, total } = await getArticleList(industry.id, n);
  const here = n > PAGE ? `/articles?n=${n}` : "/articles";
  const flowHref = `/timeline?industry=${encodeURIComponent(industry.id)}`;

  return (
    <>
      <TopBar title="전체 기사" />
      {/* v1.15 01 전체 기사: 관심 산업 선택 → 최신 기사 소제목 → 산업 흐름 보기 → 뉴스카드 목록 */}
      <main className="flex flex-1 flex-col px-5 pt-6">
        <FlowEntryLink href="/onboarding" className={grayButtonClass}>
          관심 산업 선택
        </FlowEntryLink>

        <SectionTitle className="mt-6" aside={<span className="t-label-sm text-ink-2">최신순</span>}>
          최신 기사
        </SectionTitle>
        <p className="mt-3 t-body-sm text-ink-2">편집자 검토 전 기사예요. 월별 흐름은 검토 후 한 달에 한 번 정리해요.</p>

        <section aria-labelledby="industry-title" className="mt-6">
          <h3 id="industry-title" className="t-label-md text-ink-2">
            {industry.name}
          </h3>
          <FlowEntryLink href={flowHref} className={`${grayButtonClass} mt-3`}>
            {industry.name} 산업 흐름 보기
          </FlowEntryLink>
          {articles.length === 0 ? (
            <p className="py-6 t-body-sm text-ink-2">아직 기사가 없어요.</p>
          ) : (
            <ul className="mt-3 flex flex-col gap-3">
              {articles.map((a) => (
                <li key={a.id}>
                  {/* 뉴스카드: 흰 직각 카드, 제목 18/700, 오른쪽 정렬 '매체명 · 발행일' */}
                  <Link
                    href={`/articles/${a.id}?from=${encodeURIComponent(here)}`}
                    className="flex flex-col gap-2 p-4 paper-card"
                  >
                    <span className="t-heading-xs">{a.title}</span>
                    <span className="self-end t-meta text-ink-3">
                      {a.publisher} · {shortDate(a.publishedAt)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {/* Figma 01: 목록 끝 오른쪽에서 돋보기 든 두더지 */}
          <div className="relative z-[1] -mt-2 flex justify-end pr-1">
            <Mole pose="magnifier" height={94} />
          </div>
          {total > n && (
            <Link href={`/articles?n=${n + PAGE}`} scroll={false} className={`${grayButtonClass} mt-6`}>
              기사 더보기 ({(total - n).toLocaleString()}건 남음) <span aria-hidden>+</span>
            </Link>
          )}
        </section>
        <div className="h-6" />
      </main>
    </>
  );
}
