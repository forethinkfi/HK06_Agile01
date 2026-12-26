import type { Metadata } from "next";
import { articleParts } from "@/lib/articleParts";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageLoading } from "@/components/layout/PageLoading";
import { BackLink } from "@/components/layout/BackLink";
import { FlowEntryLink } from "@/components/FlowEntryLink";
import { ScrapButton } from "@/components/ui/ScrapButton";
import { Divider, SectionTitle, buttonClass } from "@/components/ui";
import { ChevronDown } from "lucide-react";
import { safeReturnPath } from "@/lib/http";
import { formatDate, monthLabel } from "@/lib/flow";
import { getArticleDetail } from "@/services/repository";
import { ArticleOpenTracker, ScreenView } from "@/components/analytics/Analytics";
import { Mole } from "@/components/ui/Mole";

export const metadata: Metadata = { title: "기사" };

const PARTS = [
  { key: "fact", title: "사실" },
  { key: "context", title: "맥락" },
  { key: "impact", title: "영향" },
] as const;

/**
 * 18 기사 상세 (Figma 2063:9386): 산업 / 달 / 사건 경로, 제목·매체·발행일, 액션 가이드 소제목의 사실·맥락·영향.
 * 하단 탭 바 위에 원문 보기(Outline 2px 차콜 테두리)·흐름에서 보기(차콜 프라이머리)를 반반 나란히 고정한다 (오너 시안 2026-12-24).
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
          {/* v1.15 드롭다운 모양 (펼치기 ⌄) */}
          <summary className="flex h-[52px] cursor-pointer list-none items-center justify-between rounded-md bg-card px-4 t-label-lg shadow-default active:bg-surface [&::-webkit-details-marker]:hidden">
            <span className="group-open:hidden">펼치기</span>
            <span className="hidden group-open:inline">접기</span>
            <ChevronDown aria-hidden size={20} className="transition-transform group-open:rotate-180" />
          </summary>
          <p className="mb-3 t-body-sm text-ink-2">이 기사가 근거인 사건 {events.length}건</p>
          <ul className="mt-2 rounded-md bg-card px-4 py-1 shadow-default">
            {events.map((e) => (
              <li key={e.id}>
                <FlowEntryLink href={`/events/${e.id}`} select={{ kind: "event", id: e.id, origin: "article_detail", flowYear: article.publishedAt.slice(0, 4) }} className="flex min-h-12 items-center gap-3 active:bg-surface">
                  <span className="w-11 shrink-0 t-meta text-ink-2">{monthLabel(e.month)}</span>
                  <span className="min-w-0 flex-1 t-label-md">{e.title}</span>
                  {e.number && <span className="t-meta text-ink-2">[{e.number}]</span>}
                </FlowEntryLink>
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
              parts: articleParts(article),
              sources: [],
            }}
          />
        </div>
      </header>
      {/* Figma 18 내용물 슬롯(직계 간격 64): 기사 제목과 출처 + 구분선 → 사실·맥락·영향 흰 SLOT_Section(간격 36) → 버튼(간격 18) */}
      <main className="flex flex-1 flex-col gap-8 px-5 pt-6 pb-[76px]">{/* pb-[76px]: 하단 고정 버튼 줄(위 8 + 44 + 아래 24, 탭 바 찢긴 가장자리와 안 겹치게)에 마지막 내용이 가리지 않게 (오너 요청 2026-12-26: 간격 줄임) */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-4">
            {/* 연결된 사건이 없으면 산업과 달만 (와이어프레임 '기사 상세 표시 기준') */}
            <p className="t-meta text-ink-2">
              {industryName} / {monthLabel(article.publishedAt.slice(0, 7))}
              {flowEvent && <> / {flowEvent.title}</>}
            </p>
            <h2 className="t-heading-md">{article.title}</h2>
            <p className="t-meta text-ink-2">
              {article.publisher} · {formatDate(article.publishedAt)}
              {article.dateFromArticleKey && " (기사 키 기준)"}
            </p>
          </div>
          <Divider />
        </div>

        <section aria-label="기사 요약" className="relative flex flex-col gap-5">
          {/* Figma 18: 첫 카드('사실') 왼쪽 위에 걸터앉아 받아 적는 두더지 */}
          {parts.length > 0 && <Mole pose="glasses" height={49} className="absolute -top-[24px] left-3 z-[1]" />}
          {parts.map((p) => (
            <div key={p.key} className="flex flex-col gap-2 rounded-md bg-card p-4">
              <SectionTitle>{p.title}</SectionTitle>
              <p className="t-body-sm text-ink-2">{article[p.key]}</p>
            </div>
          ))}
          {parts.length === 0 && <p className="t-body-sm text-ink-2">이 기사의 사실·맥락·영향 요약은 아직 준비 중이에요.</p>}
          {more}
        </section>

        {/* 하단 고정 버튼 줄 (오너 시안): 원문 보기(테두리) · 흐름에서 보기(차콜)를 반반 나란히 44px, 하단 탭 바 찢긴 가장자리보다 위에 떠 있다.
            뒤 글이 비치지 않게 종이색 그라데이션을 깐다. 버튼 위 끝(아래에서 68px)까지는 꽉 찬 종이색이고 그 위 16px 만 흐려진다 */}
        <div className="fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-20 mx-auto flex w-full max-w-[393px] gap-3 bg-linear-to-t from-paper from-82% to-transparent px-5 pt-4 pb-6">
          {article.url ? (
            <a href={article.url} target="_blank" rel="noopener noreferrer" className={buttonClass("outline", "md", "min-w-0 flex-1")}>
              원문 보기
              <span className="sr-only">(새 창)</span>
            </a>
          ) : (
            <button type="button" disabled className={buttonClass("outline", "md", "min-w-0 flex-1")}>
              원문 링크 준비 중
            </button>
          )}
          {flowEventId && (
            <FlowEntryLink
              href={`/events/${flowEventId}`}
              select={{ kind: "event", id: flowEventId, origin: "article_detail", flowYear: article.publishedAt.slice(0, 4) }}
              className={buttonClass("primary", "md", "min-w-0 flex-1")}
            >
              흐름에서 보기
            </FlowEntryLink>
          )}
        </div>
      </main>
    </>
  );
}
