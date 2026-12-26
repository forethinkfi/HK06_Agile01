import Link from "next/link";
import { articleParts } from "@/lib/articleParts";
import { formatDate } from "@/lib/flow";
import { LabelTag } from "@/components/ui";
import { ScrapButton } from "@/components/ui/ScrapButton";
import { TrackedLink } from "@/components/analytics/Analytics";
import type { Selection } from "@/lib/analytics";
import type { Article } from "@/types/domain";

/**
 * 뉴스카드 (v1.7): 흰 배경, 직각, 패딩 16, 내부 간격 8, 기본 그림자, 테두리 없음.
 * 제목 18/700/26, 메타데이터 '매체명 · 발행일' 12/400/18 은 오른쪽 정렬.
 * 기사 본문은 보여주지 않고, 요약 한 줄과 출처만 보여준다.
 */
export function ArticleCard({
  article,
  number,
  note,
  showSummary = true,
  showLabel = true,
  from,
  select,
}: {
  article: Article;
  /** 사건 안에서의 근거 번호 */
  number?: number;
  /** 사건과의 관련성 한 줄 */
  note?: string | null;
  showSummary?: boolean;
  /** 근거·분석·전망 태그 표시 (최신 기사 목록에서는 끈다) */
  showLabel?: boolean;
  /** 기사에서 "뒤로"를 누르면 돌아올 앱 안 주소 */
  from?: string;
  /** 측정: 사건에서 근거 기사를 고른 위치 (있으면 누를 때 선택 기록을 남긴다) */
  select?: Extract<Selection, { kind: "article" }>;
}) {
  const meta = `${article.publisher} · ${formatDate(article.publishedAt)}${article.dateFromArticleKey ? " (기사 키 기준)" : ""}`;
  const href = from ? `/articles/${article.id}?from=${encodeURIComponent(from)}` : `/articles/${article.id}`;
  const linkClass = "flex min-w-0 flex-1 flex-col gap-2 active:opacity-70";
  const hasTags = number !== undefined || (showLabel && !!article.label);
  const body = (
    <>
      {hasTags && (
        <div className="flex flex-wrap items-center gap-2">
          {number !== undefined && <span className="t-label-sm text-link">[{number}]</span>}
          {showLabel && article.label && <LabelTag label={article.label} on="surface" />}
        </div>
      )}
      <h3 className="t-heading-xs text-ink">{article.title}</h3>
      {showSummary && article.fact && <p className="line-clamp-2 t-body-sm text-ink-2">{article.fact}</p>}
      {note && <p className="t-caption text-ink-3">관련성 · {note}</p>}
      <p className="text-right t-meta text-ink-3">{meta}</p>
    </>
  );
  return (
    <article className="flex gap-1 bg-card py-4 pr-1 pl-4 shadow-default">
      {select ? (
        <TrackedLink href={href} select={select} className={linkClass}>
          {body}
        </TrackedLink>
      ) : (
        <Link href={href} className={linkClass}>
          {body}
        </Link>
      )}
      <ScrapButton
        content={{
          kind: "article",
          key: `article:${article.id}`,
          title: article.title,
          body: article.fact,
          meta,
          eventId: null,
          articleId: article.id,
          url: article.url,
          basisDate: null,
          aiSummary: article.aiSummary,
          parts: articleParts(article),
          sources: number !== undefined ? [number] : [],
        }}
      />
    </article>
  );
}
