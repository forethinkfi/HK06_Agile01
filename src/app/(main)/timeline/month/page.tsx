import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageLoading } from "@/components/layout/PageLoading";
import { TopBar, headerAsideClass } from "@/components/layout/TopBar";
import { Mole } from "@/components/ui/Mole";
import { DarkButtonLink, SearchIconLink } from "@/components/wf";
import { SectionTitle, sectionActionClass } from "@/components/ui";
import { ChevronDown } from "lucide-react";
import { ScreenView } from "@/components/analytics/Analytics";
import { MemberOnly } from "@/components/ui/FlowLogin";
import { PERIOD_END, PERIOD_START } from "@/lib/flow";
import { eventsByMonth, shortDate } from "@/lib/home";
import { monthParam } from "@/lib/http";
import { getDataset } from "@/services/dataset";
import { getIndustryScope, inIndustry } from "@/services/repository";

export const metadata: Metadata = { title: "월 기사 모아보기" };

/**
 * 17 n월 기사 모아보기 (와이어프레임 v2): 주요 사건이 없는 달에 산업 전체에서 그달 발행한 기사.
 * 주소: /timeline/month?industry=ai&month=2026-05[&sort=old]
 * '다른 달 선택하기'와 뒤로 가기는 홈의 같은 달 선택 위치로 돌아간다.
 */
export default function MonthArticlesPage({ searchParams }: PageProps<"/timeline/month">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ searchParams }: Pick<PageProps<"/timeline/month">, "searchParams">) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;
  const industry = await getIndustryScope(one(sp.industry));
  const month = monthParam(one(sp.month));
  if (!industry || !month || month < PERIOD_START || month > PERIOD_END) notFound();
  const oldFirst = one(sp.sort) === "old";

  const ds = await getDataset();
  const newsCount = (eventsByMonth(ds.events.filter((e) => inIndustry(industry.id, e.industryId)), ds.articles)[month] ?? []).length;
  const articles = ds.articles
    .filter((a) => inIndustry(industry.id, a.industryId) && !a.offTopic && a.publishedAt.slice(0, 7) === month)
    .sort((a, b) => (oldFirst ? -1 : 1) * (b.publishedAt.localeCompare(a.publishedAt) || a.id.localeCompare(b.id)));

  const n = Number(month.slice(5, 7));
  const home = `/timeline?industry=${encodeURIComponent(industry.id)}&month=${month}`;
  const here = `/timeline/month?industry=${encodeURIComponent(industry.id)}&month=${month}${oldFirst ? "&sort=old" : ""}`;
  const sortHref = `/timeline/month?industry=${encodeURIComponent(industry.id)}&month=${month}${oldFirst ? "" : "&sort=old"}`;

  // 산업 흐름 화면이라 회원만 본다 (비회원은 01 + 02 로그인 안내)
  return (
    <MemberOnly next={here}>
      <ScreenView type="month_articles" industryId={industry.id} flowYear={month.slice(0, 4)} />
      <TopBar
        back={{ href: home, label: `${n}월 기사 모아보기` }}
        deco={<Mole pose="camera" height={51} className="absolute top-[14px] left-[220px]" />}
        right={
          <>
            <span className={headerAsideClass}>{month.slice(0, 4)}년</span>
            <SearchIconLink href={`/search?industry=${encodeURIComponent(industry.id)}`} />
          </>
        }
      />
      <main className="flex flex-1 flex-col px-5 pt-6">
        <SectionTitle
          as="h1"
          aside={
            <Link href={sortHref} replace scroll={false} className={sectionActionClass}>
              {oldFirst ? "오래된순" : "최신순"}
              <ChevronDown aria-hidden size={16} />
            <span className="sr-only">, 누르면 {oldFirst ? "최신순" : "오래된순"}으로 바꿔요</span>
            </Link>
          }
        >
          {industry.name} 산업 기사 {articles.length}건
        </SectionTitle>
        {newsCount === 0 && <p className="mt-4 t-body-sm text-ink-2">이달에 선정된 주요 뉴스는 없어요.</p>}
        {articles.length === 0 ? (
          <p className="mt-8 rounded-md bg-card p-4 t-body-sm text-ink-2 shadow-default">{n}월에 발행된 기사가 없어요.</p>
        ) : (
          <ul className="mt-8 flex flex-col gap-3">
            {articles.map((a) => (
              <li key={a.id}>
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
        <div aria-hidden className="h-[100px]" />
      </main>
      <div className="fixed inset-x-0 above-tabbar z-20 mx-auto w-full max-w-[393px] bg-paper px-5 pt-2 pb-5">
        <DarkButtonLink href={home}>다른 달 선택하기</DarkButtonLink>
      </div>
    </MemberOnly>
  );
}
