import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageLoading } from "@/components/layout/PageLoading";
import { BackLink } from "@/components/layout/BackLink";
import { FlowEntryLink } from "@/components/FlowEntryLink";
import { ScrapButton } from "@/components/ui/ScrapButton";
import { SearchIconLink, darkButtonClass, grayButtonClass } from "@/components/wf";
import { SectionTitle } from "@/components/ui";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { safeReturnPath } from "@/lib/http";
import { formatDate, monthLabel } from "@/lib/flow";
import { getArticleDetail } from "@/services/repository";
import { cn } from "@/lib/utils";
import { ArticleOpenTracker, ScreenView } from "@/components/analytics/Analytics";
import { Mole } from "@/components/ui/Mole";

export const metadata: Metadata = { title: "기사" };

const PARTS = [
  { key: "fact", title: "사실" },
  { key: "context", title: "맥락" },
  { key: "impact", title: "영향" },
] as const;

/**
 * 18 기사 상세 (v1.15): 산업 / 달 / 사건 경로, 제목·매체·발행일, 액션 가이드 소제목의 사실·맥락·영향.
 * 아래에 원문 보기(세컨더리)·흐름에서 보기(차콜 프라이머리, 강조)를 52px 버튼으로 둔다.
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
  const parts = PARTS.filter((p) => article[p.key]);
  const flowEvent = events.find((e) => e.id === flowEventId) ?? null;
  const back = safeReturnPath(sp.from) ?? (flowEventId ? `/events/${flowEventId}` : "/articles");

  // 요약 아래에 이어 붙는 내용
  const more = (
    <>
      {parts.length > 0 && article.aiSummary && (
        <p className="t-meta text-ink-2">AI가 기사로 정리한 요약이에요. 원문으로 확인해 주세요.</p>
      )}

      {/* 사건이 하나면 아래 '흐름에서 보기'와 같은 곳이라 여러 건일 때만 보여준다 */}
      {events.length > 1 && (
        <details className="group">
          <p className="mb-3 t-body-sm text-ink-2">이 기사가 근거인 사건 {events.length}건</p>
          {/* v1.15 드롭다운 모양 (펼치기 ⌄) */}
          <summary className="flex h-[52px] cursor-pointer list-none items-center justify-between rounded-md bg-card px-4 t-label-lg shadow-default active:bg-surface [&::-webkit-details-marker]:hidden">
            <span className="group-open:hidden">펼치기</span>
            <span className="hidden group-open:inline">접기</span>
            <ChevronDown aria-hidden size={20} className="transition-transform group-open:rotate-180" />
          </summary>
          <ul className="mt-2 rounded-md bg-card px-4 py-1 shadow-default">
            {events.map((e) => (
              <li key={e.id}>
                <Link href={`/events/${e.id}`} className="flex min-h-12 items-center gap-3 active:bg-surface">
                  <span className="w-11 shrink-0 t-meta text-ink-2">{monthLabel(e.month)}</span>
                  <span className="min-w-0 flex-1 t-label-md">{e.title}</span>
                  {e.number && <span className="t-meta text-ink-2">[{e.number}]</span>}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );

  return (
    <>
      <ScreenView type="article" industryId={article.industryId} />
      <ArticleOpenTracker articleId={article.id} linkedEventIds={events.map((e) => e.id)} />
      <header className="app-header torn-top">
        <BackLink href={back} label="기사 상세" />
        <div className="flex shrink-0 items-center gap-4">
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
          <SearchIconLink href={`/search?industry=${encodeURIComponent(article.industryId)}`} />
        </div>
      </header>
      <main className="flex flex-1 flex-col px-5 pt-6 pb-6">
        {/* 연결된 사건이 없으면 산업과 달만 (와이어프레임 '기사 상세 표시 기준') */}
        <p className="t-meta text-ink-2">
          {industryName} / {monthLabel(article.publishedAt.slice(0, 7))}
          {flowEvent && <> / {flowEvent.title}</>}
        </p>
        <h1 className="mt-2 t-heading-md">{article.title}</h1>
        <p className="mt-2 t-meta text-ink-2">
          {article.publisher} · {formatDate(article.publishedAt)}
          {article.dateFromArticleKey && " (기사 키 기준)"}
        </p>

        {/* Figma 18: '사실' 소제목 위 왼쪽에서 받아 적는 두더지 */}
        <Mole pose="glasses" height={49} className="mt-6 -mb-2 ml-3" />
        <section aria-label="기사 요약" className="flex flex-col gap-8">
          {parts.map((p) => (
            <div key={p.key}>
              <SectionTitle>{p.title}</SectionTitle>
              <p className="mt-4 t-body-sm">{article[p.key]}</p>
            </div>
          ))}
          {parts.length === 0 && <p className="t-body-sm text-ink-2">이 기사의 사실·맥락·영향 요약은 아직 준비 중이에요.</p>}
          {more}
        </section>

        <div className="mt-8 flex flex-col gap-3">
          {article.url ? (
            <a href={article.url} target="_blank" rel="noopener noreferrer" className={grayButtonClass}>
              원문 보기 <ArrowUpRight aria-hidden size={20} />
              <span className="sr-only">(새 창)</span>
            </a>
          ) : (
            <button type="button" disabled className={cn(grayButtonClass, "text-ink-3")}>
              원문 링크 준비 중
            </button>
          )}
          {flowEventId && (
            <FlowEntryLink
              href={`/events/${flowEventId}`}
              select={{ kind: "event", id: flowEventId, origin: "article_detail", flowYear: article.publishedAt.slice(0, 4) }}
              className={darkButtonClass}
            >
              흐름에서 보기
            </FlowEntryLink>
          )}
        </div>
      </main>
    </>
  );
}
