import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageLoading } from "@/components/layout/PageLoading";
import { BackLink } from "@/components/layout/BackLink";
import { FlowEntryLink } from "@/components/FlowEntryLink";
import { ScrapButton } from "@/components/ui/ScrapButton";
import { Rule, SearchIconLink, darkButtonClass } from "@/components/wf";
import { safeReturnPath } from "@/lib/http";
import { formatDate, monthLabel } from "@/lib/flow";
import { getArticleDetail } from "@/services/repository";
import { ArticleOpenTracker, ScreenView } from "@/components/analytics/Analytics";

export const metadata: Metadata = { title: "기사" };

const PARTS = [
  { key: "fact", title: "사실" },
  { key: "context", title: "맥락" },
  { key: "impact", title: "영향" },
] as const;

/**
 * 18 기사 상세 (와이어프레임 v2): 산업 / 달 / 사건 경로, 제목·매체·발행일, 사실·맥락·영향, 원문 보기, 흐름에서 보기.
 * 기사 본문은 보여주지 않는다. 뒤로 가면 들어온 화면(기간·검색어 포함)으로 돌아간다.
 */
export default function ArticlePage({ params, searchParams }: PageProps<"/articles/[id]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ params, searchParams }: PageProps<"/articles/[id]">) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const detail = await getArticleDetail(id, Array.isArray(sp.event) ? sp.event[0] : sp.event);
  if (!detail) notFound();
  const { article, events, flowEventId, industryName } = detail;
  const meta = `${article.publisher} · ${formatDate(article.publishedAt)}${article.dateFromArticleKey ? " (기사 키 기준)" : ""}`;
  const hasSummary = PARTS.some((p) => article[p.key]);
  const flowEvent = events.find((e) => e.id === flowEventId) ?? null;
  const back = safeReturnPath(sp.from) ?? (flowEventId ? `/events/${flowEventId}` : "/articles");

  return (
    <>
      <ScreenView type="article" industryId={article.industryId} />
      <ArticleOpenTracker articleId={article.id} linkedEventIds={events.map((e) => e.id)} />
      <header className="app-header">
        <BackLink href={back} label="기사 목록" />
        <div className="flex shrink-0 items-center gap-4">
          <ScrapButton
            label="스크랩"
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
          <SearchIconLink href={`/search?industry=${encodeURIComponent(article.industryId)}`} />
        </div>
      </header>
      <main className="flex flex-1 flex-col px-5 pt-6">
        {/* 연결된 사건이 없으면 산업과 달만 (와이어프레임 '기사 상세 표시 기준') */}
        <p className="t-small text-ink-2">
          {industryName}
          <span aria-hidden>&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;</span>
          {monthLabel(article.publishedAt.slice(0, 7))}
          {flowEvent && (
            <>
              <span aria-hidden>&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;</span>
              {flowEvent.title}
            </>
          )}
        </p>
        <h1 className="mt-5 text-[23px] leading-[34px] font-bold tracking-[-0.02em]">{article.title}</h1>
        <p className="mt-[11px] t-text text-ink-2">
          {article.publisher}
          <span aria-hidden>&nbsp;&nbsp;&nbsp;·&nbsp;&nbsp;&nbsp;</span>
          {formatDate(article.publishedAt)}
          {article.dateFromArticleKey && " (기사 키 기준)"}
        </p>
        <Rule className="mt-5" />

        {hasSummary ? (
          <section aria-label="기사 요약" className="flex flex-col gap-[22px] pt-[22px]">
            {PARTS.map(
              (p) =>
                article[p.key] && (
                  <div key={p.key}>
                    <h2 className="t-item-lg">{p.title}</h2>
                    <p className="mt-[10px] t-text">{article[p.key]}</p>
                  </div>
                ),
            )}
            {article.aiSummary && <p className="t-tiny text-ink-2">AI가 기사로 정리한 요약이에요. 원문으로 확인해 주세요.</p>}
          </section>
        ) : (
          <p className="pt-[22px] t-text text-ink-2">이 기사의 사실·맥락·영향 요약은 아직 준비 중이에요.</p>
        )}

        {/* 사건이 하나면 아래 '흐름에서 보기'와 같은 곳이라 여러 건일 때만 보여준다 */}
        {events.length > 1 && (
          <details className="group mt-9 border-b border-line">
            <summary className="flex cursor-pointer list-none items-center justify-between pb-4 [&::-webkit-details-marker]:hidden">
              <span className="t-item">이 기사가 근거인 사건 {events.length}건</span>
              <span className="t-small font-bold text-ink-2">
                <span className="group-open:hidden">펼치기</span>
                <span className="hidden group-open:inline">접기</span>
                <span aria-hidden className="ml-2 text-[10px]">
                  <span className="group-open:hidden">▾</span>
                  <span className="hidden group-open:inline">▴</span>
                </span>
              </span>
            </summary>
            <ul className="pb-3">
              {events.map((e) => (
                <li key={e.id}>
                  <Link href={`/events/${e.id}`} className="flex min-h-12 items-center gap-3 active:bg-surface">
                    <span className="w-11 shrink-0 t-small text-ink-2">{monthLabel(e.month)}</span>
                    <span className="min-w-0 flex-1 t-text font-bold">{e.title}</span>
                    {e.number && <span className="t-small text-ink-2">[{e.number}]</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        )}

        <div className="mt-5 flex flex-col items-center gap-[13px] pb-6">
          {article.url ? (
            <a href={article.url} target="_blank" rel="noopener noreferrer" className={darkButtonClass}>
              원문 보기 <span aria-hidden>&nbsp;↗</span>
              <span className="sr-only">(새 창)</span>
            </a>
          ) : (
            <button type="button" disabled className={`${darkButtonClass} opacity-40`}>
              원문 링크 준비 중
            </button>
          )}
          {flowEventId && (
            <FlowEntryLink
              href={`/events/${flowEventId}`}
              select={{ kind: "event", id: flowEventId, origin: "article_detail", flowYear: article.publishedAt.slice(0, 4) }}
              className="touch-48 flex h-12 items-center t-item-md active:opacity-60"
            >
              흐름에서 보기 <span aria-hidden>&nbsp;›</span>
            </FlowEntryLink>
          )}
        </div>
      </main>
    </>
  );
}
