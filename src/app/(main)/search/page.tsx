import type { Metadata } from "next";
import { Suspense } from "react";
import { TopBar } from "@/components/layout/TopBar";
import { PageLoading } from "@/components/layout/PageLoading";
import { SearchBox } from "@/components/SearchBox";
import { ArticleCard } from "@/components/ArticleCard";
import { Notice } from "@/components/ui";
import { ScopeToggle } from "@/features/search/ScopeToggle";
import { getIndustry, search } from "@/services/repository";

export const metadata: Metadata = { title: "검색 결과" };

/** 검색 결과 (FR-10). 기본 범위는 선택한 산업, '전체 산업'을 켜면 모든 산업 */
export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <>
      <TopBar back={{ href: "/", label: "홈" }} />
      <Suspense fallback={<PageLoading />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Content({ searchParams }: Pick<PageProps<"/search">, "searchParams">) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const q = one(sp.q).trim().slice(0, 50);
  const all = one(sp.scope) === "all";
  const industry = (await getIndustry(one(sp.industry) || "semiconductor")) ?? (await getIndustry("semiconductor"));
  const industryName = industry?.name ?? "";
  const results = q ? await search(q, all ? null : (industry?.id ?? null)) : [];

  return (
    <main className="flex flex-1 flex-col gap-4 px-5 pb-12">
      <SearchBox industryId={industry?.id ?? null} defaultValue={q} allIndustries={all} />
      <ScopeToggle all={all} industryName={industryName} />
      {!q ? (
        <Notice>찾고 싶은 키워드를 입력해 주세요. 예: 삼성, HBM, 관세</Notice>
      ) : (
        <>
          <h1 className="t-label-md text-ink-2" aria-live="polite">
            ‘{q}’ · {all ? "전체 산업" : industryName} 기사 {results.length}건
          </h1>
          {results.length === 0 ? (
            <Notice>결과가 없어요. 다른 키워드로 찾거나 전체 산업에서 찾아보세요.</Notice>
          ) : (
            <ul className="flex flex-col gap-px">
              {results.map((a) => (
                <li key={a.id}>
                  <ArticleCard
                    article={a}
                    from={`/search?q=${encodeURIComponent(q)}&industry=${industry?.id ?? ""}${all ? "&scope=all" : ""}`}
                  />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </main>
  );
}
