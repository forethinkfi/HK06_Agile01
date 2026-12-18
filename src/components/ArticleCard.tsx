import Link from "next/link";
import { formatDate } from "@/lib/flow";
import { LabelTag } from "@/components/ui";
import { ScrapButton } from "@/components/ui/ScrapButton";
import type { Article } from "@/types/domain";

/**
 * 기사 카드 (radius 0, 테두리 없음, 내부 패딩 16px).
 * 기사 본문은 보여주지 않고, 요약 한 줄과 출처만 보여준다.
 */
export function ArticleCard({
  article,
  number,
  note,
  showSummary = true,
  showLabel = true,
  from,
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
}) {
  const meta = `${article.publisher} · ${formatDate(article.publishedAt)}${article.dateFromArticleKey ? " (기사 키 기준)" : ""}`;
  return (
    <article className="flex gap-1 bg-surface py-4 pr-1 pl-4">
      <Link href={from ? `/articles/${article.id}?from=${encodeURIComponent(from)}` : `/articles/${article.id}`} className="flex min-w-0 flex-1 flex-col gap-2 active:opacity-70">
        <div className="flex flex-wrap items-center gap-1.5 t-meta text-ink-3">
          {number !== undefined && <span className="t-label-sm text-link">[{number}]</span>}
          {showLabel && article.label && <LabelTag label={article.label} />}
          <span>{meta}</span>
        </div>
        <h3 className="t-label-lg text-ink">{article.title}</h3>
        {showSummary && article.fact && <p className="line-clamp-2 t-body-sm text-ink-2">{article.fact}</p>}
        {note && <p className="t-caption text-ink-3">관련성 · {note}</p>}
      </Link>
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
          sources: number !== undefined ? [number] : [],
        }}
      />
    </article>
  );
}
