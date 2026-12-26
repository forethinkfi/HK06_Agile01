import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { SquareArrowOutUpRight } from "lucide-react";
import { notFound } from "next/navigation";
import { PageLoading } from "@/components/layout/PageLoading";
import { BackLink } from "@/components/layout/BackLink";
import { ScrapButton } from "@/components/ui/ScrapButton";
import type { ScrapContent } from "@/store/library";
import { MemberOnly } from "@/components/ui/FlowLogin";
import { grayButtonClass } from "@/components/wf";
import { NewsSummaryCard, SectionTitle, citationClass } from "@/components/ui";
import { EventTabs, EventTimeline, ReopenSummaryButton, SummarySheet } from "@/features/event/EventClient";
import { EventOpenTracker, ScreenView, TrackedLink } from "@/components/analytics/Analytics";
import { monthLabel, sourceNumbers, yearMonthLabel } from "@/lib/flow";
import { shortDate } from "@/lib/home";
import { getEventDetail, type EventDetail } from "@/services/repository";
import { timelineSteps } from "@/lib/eventSteps";
import { aiSummaryEnabled, getAiSummary } from "@/services/aiSummary";
import type { Claim, ClaimLabel } from "@/types/domain";

export const metadata: Metadata = { title: "사건 상세" };

/** 와이어프레임 v2 기사 성격 표기 */
const KIND_TEXT: Record<ClaimLabel, string> = { fact: "사실", analysis: "분석", forecast: "전망" };

/**
 * 사건 상세 (Figma 10 2063:7389 · 11 2063:8081, AI 요약 2063:10749·10824).
 * 처음 열면 AI 요약 팝업이 뜨고, 닫으면 타임라인(10). 둘째 탭은 그달 관련 기사(11).
 * 헤더 'n월 사건 상세', 내용물 슬롯 위 24·직계 간격 64, 맨 아래 코발트 'n월 사건 상세 AI 요약'.
 */
export default function EventPage({ params, searchParams }: PageProps<"/events/[id]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ params, searchParams }: PageProps<"/events/[id]">) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const detail = await getEventDetail(id);
  if (!detail) notFound();
  const { event, month, articles } = detail;
  const monthText = monthLabel(month);
  // 로그인 후 돌아올 주소: 고른 탭까지 남긴다
  const here = `/events/${event.id}${sp.tab === "month" ? "?tab=month" : ""}`;
  const steps = timelineSteps(detail);

  // 사건 스크랩 (제목 옆 북마크와 AI 요약 팝업 북마크가 같은 항목)
  const eventScrap: ScrapContent = {
    kind: "event",
    key: `event:${event.id}`,
    title: event.title,
    body: event.description,
    meta: `${yearMonthLabel(month)} · ${detail.industryName}`,
    eventId: event.id,
    articleId: null,
    url: null,
    basisDate: event.basisDate,
    aiSummary: false,
    sources: [],
  };
  return (
    <MemberOnly next={here}>
      <ScreenView type="event" industryId={event.industryId} />
      <EventOpenTracker
        eventId={event.id}
        industryId={event.industryId}
        eventMonth={month}
        evidenceCount={new Set(articles.map((a) => a.article.id)).size}
      />
      <header className="app-header torn-top">
        <BackLink href={`/timeline?industry=${event.industryId}&month=${month}`} label={`${monthText} 사건 상세`} toFlow />
      </header>
      {/* Figma 10·11: 내용물 슬롯 좌우 20·위 24·직계 간격 64. 사건 제목은 화면에 따로 보이지 않고 AI 요약 팝업 제목으로 나온다 */}
      <main className="flex flex-1 flex-col gap-8 px-5 pt-6 pb-24">{/* pb-24: 오른쪽 아래 떠 있는 AI 요약 버튼(56px)이 마지막 버튼을 가리지 않게 */}
        <h2 className="sr-only">
          {monthText} 사건 상세: {event.title}
        </h2>

        {event.status !== "published" && (
          <div className="rounded-md bg-highlight-soft p-4 t-body-sm" role="note">
            <strong className="font-bold">
              {event.status === "withdrawn" ? "이 사건은 흐름에서 내려갔어요." : "이 사건은 정정되었어요."}
            </strong>
            {event.correctionNote && <p className="mt-1">{event.correctionNote}</p>}
          </div>
        )}

        <div className="-mx-5">
          <EventTabs
            initial={sp.tab === "month" ? "month" : "flow"}
            monthText={monthText}
            flow={
              <div className="flex flex-col gap-3 px-5">
                <EventTimeline steps={steps} aside={<ScrapButton label="스크랩" className="text-link!" content={eventScrap} />} />
                <Link href={`/events/${event.id}/related`} className={grayButtonClass}>
                  관련 기사 {articles.length}건 모아보기
                </Link>
              </div>
            }
            month={<MonthPanel detail={detail} monthText={monthText} scrap={<ScrapButton label="스크랩" className="text-link!" content={eventScrap} />} />}
          />
        </div>

        {/* AI 요약 다시 보기: 오른쪽 아래 떠 있는 버튼 */}
        <ReopenSummaryButton label={`${monthText} 사건 상세 AI 요약 다시 보기`} />
      </main>

      <SummarySheet
        openKey={event.id}
        scrap={<ScrapButton label="스크랩" className="text-link!" content={eventScrap} />}
        evidence={<SummaryEvidence detail={detail} />}
      >
        {event.claims.length === 0 && aiSummaryEnabled() ? (
          <Suspense fallback={<SummaryBody detail={detail} claims={event.claims} status="loading" />}>
            <AiSummary detail={detail} />
          </Suspense>
        ) : (
          <SummaryBody detail={detail} claims={event.claims} status="stored" />
        )}
      </SummarySheet>
    </MemberOnly>
  );
}

/**
 * AI 요약 · 근거형 (Figma 2063:10824): 종이색 NEWS_Panel(안쪽 12, 모서리 8)을 8px 간격으로.
 * 첫 줄 날짜(metadata 12) · 오른쪽 코발트 '기사 보러 가기'(label/small), 4px 아래 제목(label/medium)과 보조색 한 줄.
 */
function SummaryEvidence({ detail }: { detail: EventDetail }) {
  const { event, orderedArticles } = detail;
  return (
    <>
      <h3 className="sr-only">근거 기사 {orderedArticles.length}건</h3>
      <ul className="flex flex-col gap-2">
        {orderedArticles.map(({ number, article, relevance }) => (
          <li key={article.id} className="flex flex-col gap-1 rounded-md bg-paper p-3">
            <div className="flex items-center justify-between gap-3">
              <span className="t-meta text-ink">
                <span className="sr-only">[{number}] </span>
                {shortDate(article.publishedAt)}
              </span>
              <Link
                href={`/articles/${article.id}?from=${encodeURIComponent(`/events/${event.id}`)}`}
                className="touch-48 shrink-0 t-label-sm text-link active:text-link-pressed"
              >
                기사 보러 가기<span className="sr-only">: {article.title}</span>
              </Link>
            </div>
            <p className="t-label-md text-ink">{article.title}</p>
            <p className="line-clamp-1 t-label-md text-ink-2">{relevance ?? article.publisher}</p>
          </li>
        ))}
      </ul>
    </>
  );
}

async function AiSummary({ detail }: { detail: EventDetail }) {
  const claims = await getAiSummary(detail);
  return claims ? (
    <SummaryBody detail={detail} claims={claims} status="ai-draft" />
  ) : (
    <SummaryBody detail={detail} claims={detail.event.claims} status="stored" />
  );
}

/**
 * AI 요약 · 본문형 (Figma 2063:10749, NEWS_Summary 822:5711): heading/medium 24 제목 + 노란 5px 밑줄,
 * 24px 아래 body/small 14 보조색 본문. 문장 끝 [n] 은 근거 기사 번호.
 * status: ai-draft = 방금 Gemini 가 만든 초안(검토 전), stored = 저장된 요약, loading = 만드는 중
 */
function SummaryBody({
  detail,
  claims,
  status,
}: {
  detail: EventDetail;
  claims: Claim[];
  status: "ai-draft" | "stored" | "loading";
}) {
  const { event } = detail;
  const unreviewed = status === "ai-draft" || claims.some((c) => c.aiSummary && !c.reviewed);
  return (
    <div aria-busy={status === "loading"} className="flex flex-col gap-6">
      <p className="t-heading-md">
        <span className="hl-underline">{event.title}</span>
      </p>
      {claims.length === 0 ? (
        <p className="t-body-sm text-ink-2" role="status">
          {status === "loading"
            ? "AI(Gemini)가 근거 기사로 요약을 만들고 있어요. 잠시만 기다려 주세요."
            : "요약을 아직 준비하지 못했어요. 출처 기사에서 내용을 확인해 주세요."}
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          {/* 문장(출처)마다 한 줄 띄워 단을 나눈다 (오너 요청 2026-12-26) */}
          <div className="flex flex-col gap-4 t-body-sm text-ink-2">
            {claims.map((c) => {
              const nums = sourceNumbers(event, c.sourceArticleIds);
              return (
                <p key={c.section}>
                  {c.text}
                  {/* 출처는 번호 대신 Lucide square-arrow-out-up-right 아이콘(#73777D, 오너 요청 2026-12-26). 누르면 그 근거 기사 상세로 (오너 요청 2026-12-25) */}
                  {nums.map((n) => {
                    const source = detail.orderedArticles.find((a) => a.number === n);
                    if (!source) return null;
                    return (
                      <Link
                        key={n}
                        href={`/articles/${source.article.id}?from=${encodeURIComponent(`/events/${event.id}`)}`}
                        aria-label={`근거 기사 ${n}: ${source.article.title}`}
                        title={source.article.title}
                        className={citationClass}
                      >
                        <SquareArrowOutUpRight aria-hidden size={12} strokeWidth={2} />
                      </Link>
                    );
                  })}
                </p>
              );
            })}
          </div>
          <p className="t-meta text-ink-3">
            {unreviewed
              ? "AI(Gemini)가 근거 기사로 만든 초안이에요. 검토 전이라 틀릴 수 있으니 문장 끝 아이콘을 눌러 출처 기사를 확인해 주세요."
              : "AI가 근거 기사로 쓴 요약이에요. 문장 끝 아이콘을 누르면 출처 기사로 가요."}
          </p>
        </div>
      )}
    </div>
  );
}

/**
 * 11 n월 기사만 보기 (Figma 2063:8081): 소제목 'n월 관련 기사' + 북마크, 16px 아래 흰 NEWS_SummaryCard 를 12px 간격으로.
 * 카드: 회색 태그(사실·분석·전망) · 날짜, 오른쪽 코발트 '뉴스 n'(근거 번호), 제목 heading/xsmall 18.
 */
function MonthPanel({ detail, monthText, scrap }: { detail: EventDetail; monthText: string; scrap: ReactNode }) {
  const { event, monthArticles } = detail;
  return (
    <section aria-labelledby="month-articles-title" className="flex flex-col gap-4 px-5">
      <SectionTitle id="month-articles-title" aside={scrap}>
        {monthText} 관련 기사
      </SectionTitle>
      {monthArticles.length === 0 ? (
        <p className="rounded-md bg-card p-4 t-body-sm text-ink-2 shadow-default">{monthText}에 나온 기사가 아직 없어요.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {monthArticles.map((a) => (
            <li key={a.article.id}>
              <TrackedLink
                href={`/articles/${a.article.id}?from=${encodeURIComponent(`/events/${event.id}?tab=month`)}`}
                select={{ kind: "article", id: a.article.id, origin: "month_tab", eventId: event.id }}
                className="block rounded-md active:opacity-80"
              >
                <NewsSummaryCard
                  tag={a.article.label ? KIND_TEXT[a.article.label] : undefined}
                  meta={
                    <>
                      <span className="sr-only">{a.article.publisher}, </span>
                      {shortDate(a.article.publishedAt)}
                    </>
                  }
                  right={<span className="t-heading-section">뉴스 {a.number}</span>}
                  title={a.article.title}
                  titleAs="span"
                />
              </TrackedLink>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
