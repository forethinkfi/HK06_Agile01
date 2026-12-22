import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { PageLoading } from "@/components/layout/PageLoading";
import { TopBar } from "@/components/layout/TopBar";
import { FlowEntryLink } from "@/components/FlowEntryLink";
import { Rule, TitleRow, grayButtonClass } from "@/components/wf";
import { Notice } from "@/components/ui";
import { shortDate } from "@/lib/home";
import { getArticleList, getIndustry } from "@/services/repository";
import { ScreenView } from "@/components/analytics/Analytics";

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
  const industry = (await getIndustry(one(sp.industry) || "semiconductor")) ?? (await getIndustry("semiconductor"));
  if (!industry) return <Notice>산업 정보를 불러오지 못했어요.</Notice>;
  const n = Math.min(Math.max(Number(one(sp.n)) || PAGE, PAGE), 3000);
  const { articles, total } = await getArticleList(industry.id, n);
  const here = n > PAGE ? `/articles?n=${n}` : "/articles";
  const flowHref = `/timeline?industry=${encodeURIComponent(industry.id)}`;

  return (
    <>
      <TopBar
        title="전체 기사"
        right={
          <FlowEntryLink href="/onboarding" className="touch-48 t-small font-bold text-ink-2 active:opacity-60">
            관심 산업 선택
          </FlowEntryLink>
        }
      />
      <main className="flex flex-1 flex-col px-5 pt-[26px]">
        <TitleRow as="h2" title="최신 기사" titleClass="t-lead" aside="최신순" />
        <p className="mt-[14px] max-w-[260px] t-text text-ink-2">
          편집자 검토 전 기사예요. 월별 흐름은 검토 후 한 달에 한 번 정리해요.
        </p>

        <section aria-labelledby="industry-title" className="mt-[34px]">
          <div className="flex items-center justify-between gap-3 pb-[17px]">
            <h3 id="industry-title" className="t-item-lg">
              {industry.name}
            </h3>
            <FlowEntryLink href={flowHref} className="touch-48 t-small font-bold text-ink-2 active:opacity-60">
              {industry.name} 산업 흐름 보기 <span aria-hidden>&nbsp;›</span>
            </FlowEntryLink>
          </div>
          <Rule />
          {articles.length === 0 ? (
            <p className="py-6 t-text text-ink-2">아직 기사가 없어요.</p>
          ) : (
            <ul>
              {articles.map((a) => (
                <li key={a.id} className="border-b border-line">
                  <Link
                    href={`/articles/${a.id}?from=${encodeURIComponent(here)}`}
                    className="flex flex-col pt-[23px] pb-[13px] active:bg-surface"
                  >
                    <span className="t-item-lg">{a.title}</span>
                    {(a.fact ?? a.context) && (
                      <span className="mt-2 line-clamp-2 t-text">{a.fact ?? a.context}</span>
                    )}
                    <span className="mt-[9px] t-small text-ink-2">
                      {a.publisher}
                      <span aria-hidden>&nbsp;&nbsp;·&nbsp;&nbsp;</span>
                      {shortDate(a.publishedAt)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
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
