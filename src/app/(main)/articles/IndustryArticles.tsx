import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { NewsSummaryCard, Notice, SectionTitle, flowLinkClass } from "@/components/ui";
import { Mole } from "@/components/ui/Mole";

/** 산업 구역에 보이는 최신 기사 수 */
export const SECTION_SHOWN = 3;

export interface ArticleItem {
  id: string;
  title: string;
  /** '매체 · MM.DD' */
  meta: string;
  fact: string | null;
}

/** 기사 카드 목록 (NEWS_SummaryCard White, 간격 16). 카드 전체가 기사 상세 링크 */
export function ArticleCards({ articles, from }: { articles: ArticleItem[]; from: string }) {
  return (
    <ul className="flex flex-col gap-4">
      {articles.map((a) => (
        <li key={a.id}>
          <Link href={`/articles/${a.id}?from=${encodeURIComponent(from)}`} className="block rounded-md active:opacity-70">
            <NewsSummaryCard tone="white" meta={a.meta} title={a.title} description={a.fact ?? undefined} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

/**
 * 01 전체 기사의 산업 구역 (SLOT_Section): 액션 가이드 소제목 + '기사 전체 보기 >' → 최신 기사 카드 3개,
 * 마지막 카드 오른쪽 아래 모서리에 걸친 돋보기 두더지. 기사가 없는 산업은 소제목 + '준비 중' 안내 카드만.
 */
export function IndustryArticles({
  industry,
  articles,
  from,
}: {
  industry: { id: string; name: string };
  articles: ArticleItem[];
  /** 기사 상세에서 '뒤로'를 누르면 돌아올 주소 */
  from: string;
}) {
  const titleId = `industry-${industry.id}`;
  const ready = articles.length > 0;
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-4">
      <SectionTitle
        as="h3"
        id={titleId}
        aside={
          ready ? (
            <Link href={`/articles?industry=${encodeURIComponent(industry.id)}`} className={flowLinkClass}>
              기사 전체 보기
              <span className="sr-only"> ({industry.name})</span>
              <ChevronRight aria-hidden size={14} strokeWidth={2} />
            </Link>
          ) : undefined
        }
      >
        {industry.name}
      </SectionTitle>
      {ready ? (
        <div className="relative">
          <ArticleCards articles={articles.slice(0, SECTION_SHOWN)} from={from} />
          {/* 마지막 카드 오른쪽 아래 돋보기 두더지 (높이 48). 카드 아래 여백(16)에 18px 걸치고 30px 만 아래로 나가
              구역 사이(32) 안에 머문다 → 카드 글자·다음 구역 '기사 전체 보기'를 가리지 않는다 (오너 요청 2026-12-25) */}
          <Mole pose="magnifier" height={48} className="pointer-events-none absolute top-full right-0 z-[1] -mt-4 -scale-x-100" />
        </div>
      ) : (
        <Notice>{industry.name} 산업 기사는 준비 중이에요.</Notice>
      )}
    </section>
  );
}
