import type { Metadata } from "next";
import { Suspense } from "react";
import { TopBar } from "@/components/layout/TopBar";
import { PageLoading } from "@/components/layout/PageLoading";
import { SearchBox } from "@/components/SearchBox";
import { ArticleCard } from "@/components/ArticleCard";
import { Notice } from "@/components/ui";
import { ScopeToggle } from "@/features/search/ScopeToggle";
import { MonthPickerUrl } from "@/components/MonthPickerUrl";
import { normalizeRange, parseMonthSelection, selectionText, yearMonthLabel } from "@/lib/flow";
import { monthParam } from "@/lib/http";
import { getIndustry, search } from "@/services/repository";
import { ScreenView } from "@/components/analytics/Analytics";

export const metadata: Metadata = { title: "검색 결과" };

/**
 * 검색 결과 (FR-10). 키워드와 기간(드롭다운)을 함께 고를 수 있다.
 * 기본 범위는 선택한 산업, '전체 산업'을 켜면 모든 산업. 기간만 고르면 그 기간의 기사를 보여준다.
 */
export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <>
      <ScreenView type="search" />
      <TopBar back={{ href: "/home", label: "홈" }} />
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
  // 기간(연도 + 여러 달)은 필수. 이전 주소의 from·to 도 받는다
  const { from, to } = normalizeRange(monthParam(one(sp.from) || null) ?? null, monthParam(one(sp.to) || null) ?? null);
  const selection = parseMonthSelection(one(sp.year) || null, one(sp.m) || null);
  const hasPeriod = Boolean(selection || from || to);
  const results = hasPeriod
    ? await search(q, all ? null : (industry?.id ?? null), { from, to, months: selection?.list ?? null })
    : [];
  const periodText = selection
    ? `${selectionText(selection.years, selection.months)}`
    : `${yearMonthLabel(from ?? "2025-01")} – ${yearMonthLabel(to ?? "2026-12")}`;
  const backHref = `/search?${new URLSearchParams({
    ...(q ? { q } : {}),
    industry: industry?.id ?? "",
    ...(all ? { scope: "all" } : {}),
    ...(selection ? { year: selection.years.join(","), ...(selection.months.length ? { m: selection.months.join(",") } : {}) } : {}),
    ...(from ? { from } : {}),
    ...(to ? { to } : {}),
  }).toString()}`;

  return (
    <main className="flex flex-1 flex-col gap-4 px-5 pb-12">
      <SearchBox industryId={industry?.id ?? null} defaultValue={q} allIndustries={all} from={from} to={to} year={selection ? selection.years.join(",") : null} months={selection?.months ?? []} />
      <MonthPickerUrl years={selection?.years ?? []} months={selection?.months ?? []} />
      <ScopeToggle all={all} industryName={industryName} />
      {!hasPeriod ? (
        <Notice>검색하려면 기간(연도)을 먼저 골라 주세요. 키워드는 함께 써도 되고 비워도 돼요.</Notice>
      ) : (
        <>
          <h1 className="t-label-md text-ink-2" aria-live="polite">
            {q ? `‘${q}’ · ` : ""}{periodText} · {all ? "전체 산업" : industryName} 기사 {results.length}건
          </h1>
          {results.length === 0 ? (
            <Notice>결과가 없어요. 다른 키워드나 기간으로 찾거나 전체 산업에서 찾아보세요.</Notice>
          ) : (
            <ul className="flex flex-col gap-3">
              {results.map((a) => (
                <li key={a.id}>
                  <ArticleCard article={a} from={backHref} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </main>
  );
}
