import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { PageLoading } from "@/components/layout/PageLoading";
import { BackLink } from "@/components/layout/BackLink";
import { ArticleCard } from "@/components/ArticleCard";
import { AiBadge, LabelTag, Notice, SectionTitle, SourceRefs } from "@/components/ui";
import { ScrapButton } from "@/components/ui/ScrapButton";
import { EventTabs, StepArticles } from "@/features/event/EventClient";
import { EventOpenTracker, ScreenView } from "@/components/analytics/Analytics";
import { formatDate, monthLabel, sourceNumbers, yearMonthLabel } from "@/lib/flow";
import { getEventDetail, type EventDetail } from "@/services/repository";
import { aiSummaryEnabled, getAiSummary } from "@/services/aiSummary";
import { SECTION_TEXT, STEP_TEXT, type Claim } from "@/types/domain";

export const metadata: Metadata = { title: "사건 상세" };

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
  const { event, industryName, month } = detail;
  const monthText = monthLabel(month);
  const basis = `${formatDate(event.basisDate)} 기준`;

  return (
    <>
      <ScreenView type="event" industryId={event.industryId} />
      <EventOpenTracker
        eventId={event.id}
        industryId={event.industryId}
        eventMonth={month}
        evidenceCount={new Set(detail.articles.map((a) => a.article.id)).size}
      />
      <header className="app-header">
        <BackLink href={`/timeline?industry=${event.industryId}`} label={`${industryName} 산업 흐름`} toFlow />
      </header>
      <main className="flex flex-1 flex-col pb-12">
        <div className="flex items-start gap-2 px-5 pt-3 pb-4">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <p className="t-meta text-ink-3">{basis}</p>
            <p className="t-label-md text-ink-2">
              {yearMonthLabel(month)} · {industryName}
              {event.datePrecision === "unknown" && ` · 발생일 미확인 · 보도일 ${formatDate(event.reportedAt)}`}
            </p>
            <h1 className="t-heading-sm">{event.title}</h1>
          </div>
          <ScrapButton
            content={{
              kind: "event",
              key: `event:${event.id}`,
              title: event.title,
              body: event.description,
              meta: `${yearMonthLabel(month)} · ${industryName}`,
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
          <div className="mx-5 mb-4 rounded-md bg-highlight-soft p-4 t-body-sm" role="note">
            <strong className="t-label-md">
              {event.status === "withdrawn" ? "이 사건은 흐름에서 내려갔어요." : "이 사건은 정정되었어요."}
            </strong>
            {event.correctionNote && <p className="mt-1">{event.correctionNote}</p>}
          </div>
        )}

        <EventTabs
          initial={sp.tab === "month" ? "month" : "flow"}
          monthText={monthText}
          flow={<FlowPanel detail={detail} />}
          month={<MonthPanel detail={detail} monthText={monthText} />}
        />
      </main>
    </>
  );
}

function FlowPanel({ detail }: { detail: EventDetail }) {
  const { event, articles } = detail;
  const articleById = new Map(articles.map((a) => [a.article.id, a]));

  return (
    <div className="flex flex-col gap-8 px-5 pt-5">
      {/* 사건 요약: Gemini 가 켜져 있으면 바로 만든 요약, 아니면(또는 실패하면) 저장된 요약 */}
      {/* 미리 만들어 저장한 요약이 있으면 바로 보여준다. 없을 때만 화면에서 Gemini 로 만든다(예비) */}
      {event.claims.length === 0 && aiSummaryEnabled() ? (
        <Suspense fallback={<SummaryPanel detail={detail} claims={event.claims} status="loading" />}>
          <AiSummary detail={detail} />
        </Suspense>
      ) : (
        <SummaryPanel detail={detail} claims={event.claims} status="stored" />
      )}

      {/* 사건 타임라인: 시작 → 선택한 사건 → 주요 변화 → 현재, 끝에 전망 한 줄 */}
      <section className="flex flex-col gap-3" aria-labelledby="timeline-title">
        <SectionTitle>
          <span id="timeline-title">사건 전체 흐름</span>
        </SectionTitle>
        {event.timeline.length === 0 ? (
          <Notice>아직 확인된 후속 기사가 없어요.</Notice>
        ) : (
          <ol className="flex flex-col border-l-2 border-neutral-300">
            {event.timeline.map((s, i) => {
              const stepArticles = s.articleIds.flatMap((id) => articleById.get(id) ?? []);
              const nums = stepArticles.map((a) => a.number);
              return (
                <li key={i} className="relative grid grid-cols-[1fr_auto_auto] items-center gap-x-1 py-2 pl-5">
                  <span
                    aria-hidden
                    className={`absolute top-5 -left-[7px] size-3 rounded-full ${s.kind === "selected" ? "bg-highlight ring-2 ring-action" : "bg-action"}`}
                  />
                  <div className="flex flex-col">
                    <span className="t-timeline-date text-ink-3">
                      {STEP_TEXT[s.kind]} · {s.period.replace("-", ".")}
                    </span>
                    <span className={s.kind === "selected" ? "t-label-lg" : "t-body-md"}>{s.text}</span>
                  </div>
                  {stepArticles.length > 0 ? (
                    <StepArticles count={stepArticles.length}>
                      <ul className="mt-2 flex flex-col gap-3">
                        {stepArticles.map((a) => (
                          <li key={a.article.id}>
                            <ArticleCard article={a.article} number={a.number} showSummary={false} from={`/events/${event.id}`} select={{ kind: "article", id: a.article.id, origin: "timeline_step", eventId: event.id }} />
                          </li>
                        ))}
                      </ul>
                    </StepArticles>
                  ) : (
                    <span className="px-2 t-label-md text-ink-3">0건</span>
                  )}
                  <ScrapButton
                    content={{
                      kind: "step",
                      key: `step:${event.id}:${i}`,
                      title: `${event.title} · ${STEP_TEXT[s.kind]}`,
                      body: s.text,
                      meta: `${s.period.replace("-", ".")} · 기사 ${stepArticles.length}건`,
                      eventId: event.id,
                      articleId: null,
                      url: null,
                      basisDate: event.basisDate,
                      aiSummary: false,
                      sources: nums,
                    }}
                  />
                </li>
              );
            })}
          </ol>
        )}
        {event.outlook && (
          <div className="flex items-start gap-2 rounded-md bg-surface p-4">
            <LabelTag label="forecast" className="mt-px" />
            <p className="min-w-0 flex-1 t-body-md">{event.outlook}</p>
          </div>
        )}
        <p className="t-caption text-ink-3">타임라인은 시간 순서만 보여줘요. 앞 단계가 뒤 단계의 원인이라는 뜻은 아니에요.</p>
      </section>

      <section id="sources" className="flex scroll-mt-28 flex-col gap-3" aria-labelledby="sources-title">
        <SectionTitle
          aside={
            <Link href={`/events/${event.id}/related`} className="flex h-12 items-center t-label-md text-link">
              관련 뉴스 흐름 <ChevronRight aria-hidden size={16} />
            </Link>
          }
        >
          <span id="sources-title">근거 기사 {articles.length}건</span>
        </SectionTitle>
        {articles.length === 0 ? (
          <Notice>연결된 기사가 아직 없어요.</Notice>
        ) : (
          <ul className="flex flex-col gap-3">
            {detail.orderedArticles.map((a) => (
              <li key={a.article.id}>
                <ArticleCard article={a.article} number={a.number} note={a.relevance} from={`/events/${event.id}`} select={{ kind: "article", id: a.article.id, origin: "sources", eventId: event.id }} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

async function AiSummary({ detail }: { detail: EventDetail }) {
  const claims = await getAiSummary(detail);
  return claims ? (
    <SummaryPanel detail={detail} claims={claims} status="ai-draft" />
  ) : (
    <SummaryPanel detail={detail} claims={detail.event.claims} status="stored" />
  );
}

/**
 * 사건 요약 패널 (핵심 변화 · 변화 배경 · 향후 전망, 문장마다 근거 번호).
 * status: ai-draft = 방금 Gemini 가 만든 초안(검토 전), stored = 저장된 요약, loading = 초안을 만드는 중
 */
function SummaryPanel({
  detail,
  claims,
  status,
}: {
  detail: EventDetail;
  claims: Claim[];
  status: "ai-draft" | "stored" | "loading";
}) {
  const { event, articles } = detail;
  if (claims.length === 0) {
    // 저장된 요약이 없는 사건: 만드는 중이면 안내, 못 만들었으면 근거 기사로 안내
    return (
      <section className="rounded-lg bg-surface p-5 shadow-default" aria-labelledby="summary-title" aria-busy={status === "loading"}>
        <h2 id="summary-title" className="mb-2 flex items-center gap-2 t-heading-section">
          전체 흐름 요약 {status !== "stored" && <AiBadge />}
        </h2>
        <p className="t-body-sm text-ink-2" role="status">
          {status === "loading"
            ? "AI(Gemini)가 근거 기사로 요약을 만들고 있어요. 잠시만 기다려 주세요."
            : "요약을 아직 준비하지 못했어요. 아래 근거 기사에서 내용을 확인해 주세요."}
        </p>
        <a href="#sources" className="mt-1 flex h-12 items-center t-label-md text-link">
          근거 기사 {articles.length}건 <ChevronRight aria-hidden size={16} />
        </a>
      </section>
    );
  }
  const hasAi = status === "ai-draft" || claims.some((c) => c.aiSummary);
  // AI 가 썼고 팀이 아직 확인하지 않은 문장이 있으면 '검토 전'
  const unreviewed = status === "ai-draft" || claims.some((c) => c.aiSummary && !c.reviewed);
  return (
    <section className="rounded-lg bg-surface p-5 shadow-default" aria-labelledby="summary-title" aria-busy={status === "loading"}>
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 id="summary-title" className="flex flex-wrap items-center gap-2 t-heading-section">
          전체 흐름 요약 {hasAi && <AiBadge />}
          {unreviewed && (
            <span className="inline-flex h-6 shrink-0 items-center whitespace-nowrap rounded-sm bg-neutral-200 px-1.5 t-label-sm text-ink-2">
              검토 전
            </span>
          )}
        </h2>
        <a href="#sources" className="flex h-12 shrink-0 items-center t-label-md text-link">
          근거 기사 {articles.length}건 <ChevronRight aria-hidden size={16} />
        </a>
      </div>
      <dl className="flex flex-col gap-4">
        {claims.map((c) => {
          const nums = sourceNumbers(event, c.sourceArticleIds);
          return (
            <div key={c.section} className="flex gap-1">
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <dt className="flex items-center gap-2 t-label-md text-ink-2">
                  {SECTION_TEXT[c.section]} <LabelTag label={c.label} on="surface" />
                </dt>
                <dd className="t-body-md">
                  {c.text}
                  <SourceRefs numbers={nums} />
                </dd>
              </div>
              <ScrapButton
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
          );
        })}
      </dl>
      <p className="mt-4 t-caption text-ink-3" role={status === "loading" ? "status" : undefined}>
        {status === "loading"
          ? "AI(Gemini)가 근거 기사로 최신 요약을 만들고 있어요. 그동안 저장된 요약을 보여드려요."
          : unreviewed
            ? "AI(Gemini)가 근거 기사로 만든 초안이에요. 팀 검토 전이라 틀릴 수 있으니 문장 끝 번호로 근거 기사를 확인해 주세요."
            : hasAi
              ? "AI(Gemini)가 근거 기사로 쓴 요약이에요. 문장 끝 번호로 근거 기사를 직접 확인해 주세요."
              : "문장 끝 번호로 근거 기사를 확인할 수 있어요."}
      </p>
    </section>
  );
}

function MonthPanel({ detail, monthText }: { detail: EventDetail; monthText: string }) {
  const { event, monthArticles } = detail;
  const monthArticleIds = new Set(monthArticles.map(({ article }) => article.id));
  const otherMonthArticles = detail.orderedArticles.filter(({ article }) => !monthArticleIds.has(article.id));
  return (
    <div className="flex flex-col gap-6 px-5 pt-5">
      {event.monthSummary && (
        <section className="rounded-lg bg-surface p-5 shadow-default">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 t-heading-section">
              {monthText} 요약 <AiBadge />
            </h2>
            <span className="t-label-md text-ink-3">{monthText} 기사 {monthArticles.length}건</span>
          </div>
          <p className="t-body-md">{event.monthSummary}</p>
          {event.monthStatus && (
            <p className="mt-3 rounded-sm bg-highlight-soft px-3 py-2 t-label-md">
              {monthText} 당시 · {event.monthStatus}
            </p>
          )}
        </section>
      )}
      <section className="flex flex-col gap-3">
        <SectionTitle aside={<span className="t-label-sm text-ink-3">직접 근거 우선 · 최신순</span>}>
          {monthText} 기사 {monthArticles.length}건
        </SectionTitle>
        {monthArticles.length === 0 ? (
          <Notice>{monthText}에 나온 기사가 아직 없어요.</Notice>
        ) : (
          <ul className="flex flex-col gap-3">
            {monthArticles.map((a) => (
              <li key={a.article.id}>
                <ArticleCard article={a.article} number={a.number} note={a.relevance} from={`/events/${event.id}`} select={{ kind: "article", id: a.article.id, origin: "month_tab", eventId: event.id }} />
              </li>
            ))}
          </ul>
        )}
      </section>
      {otherMonthArticles.length > 0 && (
        <section className="flex flex-col gap-3" aria-labelledby="other-month-sources-title">
          <SectionTitle>
            <span id="other-month-sources-title">다른 달에 보도된 근거 기사 {otherMonthArticles.length}건</span>
          </SectionTitle>
          <ul className="flex flex-col gap-3">
            {otherMonthArticles.map((a) => (
              <li key={a.article.id}>
                <ArticleCard article={a.article} number={a.number} note={a.relevance} from={`/events/${event.id}?tab=month`} select={{ kind: "article", id: a.article.id, origin: "month_tab", eventId: event.id }} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
