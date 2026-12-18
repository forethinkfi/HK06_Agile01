import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { PageLoading } from "@/components/layout/PageLoading";
import { BackLink } from "@/components/layout/BackLink";
import { safeReturnPath } from "@/lib/http";
import { AiBadge, LabelTag, buttonClass } from "@/components/ui";
import { ScrapButton } from "@/components/ui/ScrapButton";
import { formatDate, yearMonthLabel } from "@/lib/flow";
import { getArticleDetail } from "@/services/repository";
import { ArticleOpenTracker, ScreenView } from "@/components/analytics/Analytics";

export const metadata: Metadata = { title: "기사" };

/** 기사 상세: 제목·매체·발행일, 사실·맥락·영향, 원문 보기, 흐름에서 보기. 기사 본문은 보여주지 않는다 */
export default function ArticlePage({ params, searchParams }: PageProps<"/articles/[id]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

const PARTS = [
  { key: "fact", title: "사실" },
  { key: "context", title: "맥락" },
  { key: "impact", title: "영향" },
] as const;

async function Content({ params, searchParams }: PageProps<"/articles/[id]">) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const detail = await getArticleDetail(id);
  if (!detail) notFound();
  const { article, events, flowEventId } = detail;
  const meta = `${article.publisher} · ${formatDate(article.publishedAt)}${article.dateFromArticleKey ? " (기사 키 기준)" : ""}`;
  const hasSummary = PARTS.some((p) => article[p.key]);

  return (
    <>
      <ScreenView type="article" industryId={article.industryId} />
      <ArticleOpenTracker articleId={article.id} linkedEventIds={events.map((e) => e.id)} />
      <header className="app-header">
        <BackLink href={safeReturnPath(sp.from) ?? (flowEventId ? `/events/${flowEventId}` : "/home")} label="기사" />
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
            sources: [],
          }}
        />
      </header>
      <main className="flex flex-1 flex-col gap-5 px-5 pt-6 pb-12">
        <div className="flex flex-col gap-2">
          <p className="flex flex-wrap items-center gap-1.5 t-meta text-ink-3">
            {article.label && <LabelTag label={article.label} />}
            {meta}
          </p>
          <h1 className="t-heading-xs">{article.title}</h1>
        </div>

        {hasSummary ? (
          <section className="flex flex-col gap-5 bg-surface p-4" aria-label="기사 요약">
            {article.aiSummary && <AiBadge className="self-start" />}
            {PARTS.map(
              (p) =>
                article[p.key] && (
                  <div key={p.key} className="flex flex-col gap-1">
                    <h2 className="t-label-md text-ink-2">{p.title}</h2>
                    <p className="t-body-md">{article[p.key]}</p>
                  </div>
                ),
            )}
          </section>
        ) : (
          <p className="rounded-md bg-surface p-4 t-body-sm text-ink-2">이 기사의 사실·맥락·영향 요약은 아직 준비 중이에요.</p>
        )}

        <div className="flex flex-col gap-2">
          {article.url ? (
            <a href={article.url} target="_blank" rel="noopener noreferrer" className={buttonClass("primary")}>
              원문 보기 <ExternalLink aria-hidden size={18} />
              <span className="sr-only">(새 창)</span>
            </a>
          ) : (
            <button type="button" disabled className={buttonClass("primary")}>
              원문 링크 준비 중
            </button>
          )}
          {flowEventId && (
            <Link href={`/events/${flowEventId}`} className={buttonClass("secondary")}>
              흐름에서 보기
            </Link>
          )}
        </div>

        {events.length > 0 && (
          <section className="flex flex-col gap-2">
            <h2 className="t-label-md text-ink-2">이 기사가 근거인 사건</h2>
            <ul className="flex flex-col gap-3">
              {events.map((e) => (
                <li key={e.id}>
                  <Link href={`/events/${e.id}`} className="flex items-center justify-between gap-3 bg-surface p-4 active:opacity-70">
                    <span className="flex flex-col">
                      <span className="t-meta text-ink-3">{yearMonthLabel(e.month)}</span>
                      <span className="t-label-md">{e.title}</span>
                    </span>
                    {e.number && <span className="t-label-sm text-link">[{e.number}]</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </>
  );
}
