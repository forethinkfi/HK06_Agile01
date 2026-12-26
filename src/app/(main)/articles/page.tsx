import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { PageLoading } from "@/components/layout/PageLoading";
import { BackLink } from "@/components/layout/BackLink";
import { FlowEntryLink } from "@/components/FlowEntryLink";
import { grayButtonClass } from "@/components/wf";
import { Notice, TitleText } from "@/components/ui";
import { shortDate } from "@/lib/home";
import { getArticleList, getIndustry, listIndustries } from "@/services/repository";
import { ScreenView } from "@/components/analytics/Analytics";
import type { Article } from "@/types/domain";
import { ArticleCards, IndustryArticles, SECTION_SHOWN, type ArticleItem } from "./IndustryArticles";

export const metadata: Metadata = { title: "전체 기사" };

/** 산업 기사 전체 보기에서 한 번에 더 불러오는 수 */
const PAGE = 30;

function toItem(a: Article): ArticleItem {
  return { id: a.id, title: a.title, meta: `${a.publisher} · ${shortDate(a.publishedAt)}`, fact: a.fact };
}

/**
 * 01 전체 기사: 로그인 없이 읽는 첫 화면. 편집자 검토 전 최신 기사를 최신순으로.
 * 검색창 → 최신 기사 안내 → 관심 산업 설정과 같은 산업 6개 구역(최신 3건, 기사 없는 산업은 '준비 중').
 * 검색창은 로그인을 확인한다(02). 기사 카드 → 18 기사 상세. '기사 전체 보기' → ?industry=<id> (그 산업 기사 전체, 최신순).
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
  if (one(sp.industry)) return <IndustryAll industryId={one(sp.industry)} n={one(sp.n)} />;

  const industries = await listIndustries();
  if (industries.length === 0) return <Notice>산업 정보를 불러오지 못했어요.</Notice>;
  const sections = await Promise.all(
    industries.map(async (industry) => ({
      industry: { id: industry.id, name: industry.name },
      articles: (await getArticleList(industry.id, SECTION_SHOWN)).articles.map(toItem),
    })),
  );

  return (
    <>
      {/* Figma 01: 상단 제목 자리에 LOGO 153×51, 위 32 (헤더 높이 88 유지) */}
      <header className="app-header torn-top justify-center !pb-1">
        <h1 className="flex h-[51px] items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/figma/logo.webp" alt="트렌디그 전체 기사" width={153} height={51} />
        </h1>
      </header>
      {/* 내용물 슬롯(헤더 아래 24, 직계 간격 64): 검색창 → 최신 기사 TITLE_Text + 안내 → 산업 구역들 */}
      <main className="flex flex-1 flex-col gap-8 px-5 pt-6 pb-6">
        {/* Input Search 모양(KeywordSearchLink 와 같음). 비로그인은 02 로그인 안내 */}
        <FlowEntryLink
          href={`/search?industry=${encodeURIComponent(industries[0].id)}`}
          className="flex h-[52px] items-center justify-between gap-3 paper-button px-4"
        >
          <span className="min-w-0 truncate t-label-lg text-ink-3">사건명 또는 키워드를 입력하세요.</span>
          <Search aria-hidden size={24} strokeWidth={2} className="shrink-0 text-ink" />
        </FlowEntryLink>

        <div className="flex flex-col gap-4">
          {/* 최신순 표시는 오너 요청으로 뺐다 (2026-12-25, 정렬은 늘 최신순) */}
          <TitleText>최신 기사</TitleText>
          <p className="t-caption text-ink-2">편집자 검토 전 기사예요. 월별 흐름은 검토 후 한 달에 한 번 정리해요.</p>
        </div>

        {sections.map((s) => (
          <IndustryArticles key={s.industry.id} industry={s.industry} articles={s.articles} from="/articles" />
        ))}
      </main>
    </>
  );
}

/** 산업 기사 전체 보기: 헤더 '< OO 기사'(뒤로는 01), 최신순 카드 목록 + 기사 더보기 */
async function IndustryAll({ industryId, n: nParam }: { industryId: string; n: string }) {
  const industry = await getIndustry(industryId);
  if (!industry) return <Notice>산업 정보를 불러오지 못했어요.</Notice>;
  const n = Math.min(Math.max(Number(nParam) || PAGE, PAGE), 3000);
  const { articles, total } = await getArticleList(industry.id, n);
  const base = `/articles?industry=${encodeURIComponent(industry.id)}`;
  const here = n > PAGE ? `${base}&n=${n}` : base;

  return (
    <>
      <header className="app-header torn-top">
        <BackLink href="/articles" label={`${industry.name} 기사`} />
      </header>
      <main className="flex flex-1 flex-col gap-6 px-5 pt-6 pb-6">
        {articles.length === 0 ? (
          <Notice>{industry.name} 산업 기사는 준비 중이에요.</Notice>
        ) : (
          <ArticleCards articles={articles.map(toItem)} from={here} />
        )}
        {total > n && (
          <Link href={`${base}&n=${n + PAGE}`} scroll={false} className={grayButtonClass}>
            기사 더보기 ({(total - n).toLocaleString()}건 남음) <span aria-hidden>+</span>
          </Link>
        )}
      </main>
    </>
  );
}
