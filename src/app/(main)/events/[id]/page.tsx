import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageLoading } from "@/components/layout/PageLoading";
import { BackLink } from "@/components/layout/BackLink";
import { headerAsideClass } from "@/components/layout/TopBar";
import { ScrapButton } from "@/components/ui/ScrapButton";
import { MemberOnly } from "@/components/ui/FlowLogin";
import { Rule, SearchIconLink } from "@/components/wf";
import { EventTabs, EventTimeline, ReopenSummaryButton, SummarySheet, type TimelineStepView } from "@/features/event/EventClient";
import { EventOpenTracker, ScreenView, TrackedLink } from "@/components/analytics/Analytics";
import { monthLabel, shortMonth, sourceNumbers, yearMonthLabel } from "@/lib/flow";
import { shortDate } from "@/lib/home";
import { getEventDetail, type EventDetail } from "@/services/repository";
import { aiSummaryEnabled, getAiSummary } from "@/services/aiSummary";
import { SECTION_TEXT, type Claim, type ClaimLabel, type TimelineStepKind } from "@/types/domain";

export const metadata: Metadata = { title: "사건 상세" };

/** 와이어프레임 v2 단계 이름 */
const STEP_LABEL: Record<TimelineStepKind, string> = { start: "발단", selected: "이 사건", change: "전개", now: "현재" };
/** 와이어프레임 v2 기사 성격 표기 */
const KIND_TEXT: Record<ClaimLabel, string> = { fact: "사실", analysis: "분석", forecast: "전망" };

/** 단계 날짜: 일까지 있으면 MM.DD, 달까지면 YY.MM */
function stepDate(period: string) {
  return period.length > 7 ? shortDate(period) : shortMonth(period);
}

/**
 * 사건 상세 (와이어프레임 v2 09·10·11).
 * 처음 열면 AI 요약 시트(09)가 올라오고, 닫으면 사건 타임라인(10). 둘째 탭은 그달 기사만(11).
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
  const articleById = new Map(articles.map((a) => [a.article.id, a]));

  const steps: TimelineStepView[] = event.timeline.map((s, i) => {
    const nums = [...new Set(s.articleIds)].flatMap((aid) => articleById.get(aid)?.number ?? []);
    // 기사 한 건으로 된 단계는 기사 제목을 큰 줄로, 단계 설명을 아래 줄로 (10)
    const headline = nums.length === 1 ? (articles.find((a) => a.number === nums[0])?.article.title ?? null) : null;
    return {
      label: STEP_LABEL[s.kind],
      date: stepDate(s.period),
      headline,
      text: s.text,
      articleCount: nums.length,
      href: `/events/${event.id}/related?step=${i}`,
      current: s.kind === "now",
      scrap: {
        kind: "step",
        key: `step:${event.id}:${i}`,
        title: `${event.title} · ${STEP_LABEL[s.kind]}`,
        body: s.text,
        meta: `${s.period.replaceAll("-", ".")} · 기사 ${nums.length}건`,
        eventId: event.id,
        articleId: null,
        url: null,
        basisDate: event.basisDate,
        aiSummary: false,
        sources: nums,
      },
    };
  });

  return (
    <MemberOnly next={here}>
      <ScreenView type="event" industryId={event.industryId} />
      <EventOpenTracker
        eventId={event.id}
        industryId={event.industryId}
        eventMonth={month}
        evidenceCount={new Set(articles.map((a) => a.article.id)).size}
      />
      <header className="app-header">
        <BackLink href={`/timeline?industry=${event.industryId}&month=${month}`} label="사건 상세" toFlow />
        <div className="flex shrink-0 items-center gap-4">
          <span className={`${headerAsideClass} font-normal`}>{shortDate(event.basisDate)} 기준</span>
          <SearchIconLink href={`/search?industry=${encodeURIComponent(event.industryId)}`} />
        </div>
      </header>
      <main className="flex flex-1 flex-col">
        <div className="flex items-start justify-between gap-3 px-5 pt-[21px] pb-[17px]">
          <h1 className="text-[20px] leading-[30px] font-bold tracking-[-0.02em]">
            {monthText}
            <span aria-hidden>&nbsp;&nbsp;·&nbsp;&nbsp;</span>
            <span className="sr-only">, </span>
            {event.title}
          </h1>
          <ScrapButton
            label="스크랩"
            className="mt-1.5"
            content={{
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
            }}
          />
        </div>

        {event.status !== "published" && (
          <div className="mx-5 mb-4 rounded-md bg-surface p-4 t-text" role="note">
            <strong className="font-bold">
              {event.status === "withdrawn" ? "이 사건은 흐름에서 내려갔어요." : "이 사건은 정정되었어요."}
            </strong>
            {event.correctionNote && <p className="mt-1">{event.correctionNote}</p>}
          </div>
        )}

        <EventTabs
          initial={sp.tab === "month" ? "month" : "flow"}
          monthText={monthText}
          flow={
            <div className="flex flex-col px-5">
              <EventTimeline steps={steps} />
              <Rule />
              <Link href={`/events/${event.id}/related`} className="touch-48 self-start pt-[19px] pb-[19px] t-item active:opacity-60">
                관련 기사 {articles.length}건 모아보기 <span aria-hidden>&nbsp;›</span>
              </Link>
              {/* 하단 탭 바 바로 위에 붙는 'AI 요약 다시 보기' (이 탭에만) */}
              <div className="sticky above-tabbar z-10 -mx-5 bg-paper px-5 pt-2 pb-5">
                <ReopenSummaryButton />
              </div>
            </div>
          }
          month={<MonthPanel detail={detail} monthText={monthText} />}
        />

      </main>

      <SummarySheet eventId={event.id}>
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

async function AiSummary({ detail }: { detail: EventDetail }) {
  const claims = await getAiSummary(detail);
  return claims ? (
    <SummaryBody detail={detail} claims={claims} status="ai-draft" />
  ) : (
    <SummaryBody detail={detail} claims={detail.event.claims} status="stored" />
  );
}

/**
 * AI 요약 시트 내용 (09): 사건 제목 + '출처 기사 n건 ›', 항목마다 회색 소제목·15px 문장·근거 번호·'저장'.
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
  const { event, articles } = detail;
  const unreviewed = status === "ai-draft" || claims.some((c) => c.aiSummary && !c.reviewed);
  return (
    <div aria-busy={status === "loading"}>
      <div className="mt-[10px] flex items-baseline justify-between gap-3 pb-[16px]">
        <p className="t-item-md">{event.title}</p>
        <Link href={`/events/${event.id}/related`} className="touch-48 shrink-0 t-small font-bold text-ink-2 active:opacity-60">
          출처 기사 {articles.length}건 <span aria-hidden>&nbsp;›</span>
        </Link>
      </div>
      <Rule />
      {claims.length === 0 ? (
        <p className="pt-5 t-text text-ink-2" role="status">
          {status === "loading"
            ? "AI(Gemini)가 근거 기사로 요약을 만들고 있어요. 잠시만 기다려 주세요."
            : "요약을 아직 준비하지 못했어요. 출처 기사에서 내용을 확인해 주세요."}
        </p>
      ) : (
        <dl className="flex flex-col gap-[23px] pt-[18px]">
          {claims.map((c) => {
            const nums = sourceNumbers(event, c.sourceArticleIds);
            return (
              <div key={c.section}>
                <div className="flex items-center justify-between">
                  <dt className="t-small font-bold text-ink-2">{SECTION_TEXT[c.section]}</dt>
                  <ScrapButton
                    label="저장"
                    content={{
                      kind: "summary",
                      key: `summary:${event.id}:${c.section}`,
                      title: `${event.title} · ${SECTION_TEXT[c.section]}`,
                      body: c.text,
                      meta: `근거 기사 ${nums.length}건${c.aiSummary && (status === "ai-draft" || !c.reviewed) ? " · AI 초안(검토 전)" : ""}`,
                      eventId: event.id,
                      articleId: null,
                      url: null,
                      basisDate: event.basisDate,
                      aiSummary: c.aiSummary,
                      sources: nums,
                    }}
                  />
                </div>
                <dd className="mt-1 text-[15px] leading-[22px] tracking-[-0.02em]">
                  {c.text}
                  {nums.length > 0 && (
                    <span className="ml-1" aria-label={`근거 기사 ${nums.join(", ")}번`}>
                      {nums.map((n) => `[${n}]`).join("")}
                    </span>
                  )}
                </dd>
              </div>
            );
          })}
        </dl>
      )}
      {claims.length > 0 && (
        <p className="mt-5 t-tiny text-ink-2">
          {unreviewed
            ? "AI(Gemini)가 근거 기사로 만든 초안이에요. 검토 전이라 틀릴 수 있으니 번호로 출처 기사를 확인해 주세요."
            : "AI가 근거 기사로 쓴 요약이에요. 문장 끝 번호로 출처 기사를 확인할 수 있어요."}
        </p>
      )}
    </div>
  );
}

/** 11 n월 기사만 보기: 그달 기사 요약 + 그달 관련 기사 (번호 · 성격 · 매체 · 날짜, 제목, '기사 보기 ›') */
function MonthPanel({ detail, monthText }: { detail: EventDetail; monthText: string }) {
  const { event, monthArticles } = detail;
  // 따로 쓴 월 요약이 없으면 그달 단계 설명을 날짜순으로 보여준다
  const monthSteps = event.timeline.filter((s) => s.period.length > 7 && s.period.slice(0, 7) === detail.month);
  const summaryNums = event.monthSummary ? monthArticles.map((a) => a.number) : [];
  return (
    <div className="flex flex-col px-5 pt-[34px]">
      <section aria-labelledby="month-summary-title">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="month-summary-title" className="t-card">
            {monthText} 기사 요약
          </h2>
          <span className="t-small font-bold text-ink-2">출처 기사 {monthArticles.length}건</span>
        </div>
        <p className="mt-[26px] t-text">
          {event.monthSummary ??
            (monthSteps.length === 0
              ? `${monthText}에 정리된 요약이 아직 없어요.`
              : monthSteps.map((s, i) => (
                  <span key={i} className="mb-2 block last:mb-0">
                    {s.text} {sourceNumbers(event, s.articleIds).map((x) => `[${x}]`).join("")}
                  </span>
                )))}
          {summaryNums.length > 0 && <span className="ml-1">{summaryNums.map((n) => `[${n}]`).join("")}</span>}
        </p>
        {event.monthStatus && <p className="mt-3 t-small text-ink-2">{monthText} 당시 · {event.monthStatus}</p>}
      </section>
      <Rule className="mt-[52px]" />
      <section aria-labelledby="month-articles-title" className="pt-9">
        <h2 id="month-articles-title" className="t-item-lg">
          {monthText} 관련 기사
        </h2>
        {monthArticles.length === 0 ? (
          <p className="py-6 t-text text-ink-2">{monthText}에 나온 기사가 아직 없어요.</p>
        ) : (
          <ul className="mt-[7px]">
            {monthArticles.map((a) => (
              <li key={a.article.id} className="border-b border-line last:border-b-0">
                <TrackedLink
                  href={`/articles/${a.article.id}?from=${encodeURIComponent(`/events/${event.id}?tab=month`)}`}
                  select={{ kind: "article", id: a.article.id, origin: "month_tab", eventId: event.id }}
                  className="flex flex-col pt-[25px] pb-4 active:bg-surface"
                >
                  <span className="t-small">
                    [{a.number}]
                    {a.article.label && (
                      <>
                        &nbsp;&nbsp;{KIND_TEXT[a.article.label]}
                      </>
                    )}
                    <span aria-hidden>&nbsp;&nbsp;·&nbsp;&nbsp;</span>
                    {a.article.publisher}
                    <span aria-hidden>&nbsp;&nbsp;·&nbsp;&nbsp;</span>
                    {shortDate(a.article.publishedAt)}
                  </span>
                  <span className="mt-[27px] t-item">{a.article.title}</span>
                  <span className="mt-[33px] self-end t-small font-bold text-ink-2">
                    기사 보기 <span aria-hidden>&nbsp;›</span>
                  </span>
                </TrackedLink>
              </li>
            ))}
          </ul>
        )}
      </section>
      <div className="h-6" />
    </div>
  );
}
