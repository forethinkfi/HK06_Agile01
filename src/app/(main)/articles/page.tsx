import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { PageLoading } from "@/components/layout/PageLoading";
import { ArticleCard } from "@/components/ArticleCard";
import { Notice } from "@/components/ui";
import { HomeSearch } from "@/features/home/HomeSearch";
import { getArticleList, getIndustry } from "@/services/repository";
import { ScreenView } from "@/components/analytics/Analytics";

export const metadata: Metadata = { title: "전체 기사" };

const PAGE = 30;

/**
 * 하단 탭 '전체 기사': 산업의 기사를 최신순으로 보여준다.
 * 위의 검색창은 홈 검색과 같다 (키워드 + 기간, 결과는 이 자리에). 반도체와 무관한 기사는 목록에서 뺀다.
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

  return (
    <main className="flex flex-1 flex-col gap-4 px-5 pt-4 pb-6">
      <h1 className="t-heading-sm">{industry.name} 전체 기사</h1>
      <HomeSearch industryId={industry.id} industryName={industry.name} returnPath={here}>
        <section className="flex flex-col gap-3" aria-labelledby="latest-title">
          <h2 id="latest-title" className="t-label-md text-ink-2">
            최신순 · 기사 {total.toLocaleString()}건
          </h2>
          {articles.length === 0 ? (
            <Notice>아직 기사가 없어요.</Notice>
          ) : (
            <ul className="flex flex-col gap-3">
              {articles.map((a) => (
                <li key={a.id}>
                  <ArticleCard article={a} from={here} showLabel={false} />
                </li>
              ))}
            </ul>
          )}
          {total > n && (
            <Link
              href={`/articles?n=${n + PAGE}`}
              scroll={false}
              className="flex h-12 items-center justify-center gap-1 rounded-md bg-surface t-label-md text-ink-2 active:bg-neutral-200"
            >
              더 보기 ({(total - n).toLocaleString()}건 남음) <ChevronDown aria-hidden size={16} />
            </Link>
          )}
        </section>
      </HomeSearch>
    </main>
  );
}
