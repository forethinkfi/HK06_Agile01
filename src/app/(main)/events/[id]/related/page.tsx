import type { Metadata } from "next";
import { articleParts } from "@/lib/articleParts";
import { Suspense } from "react";
import Image from "next/image";
import { notFound } from "next/navigation";
import { PageLoading } from "@/components/layout/PageLoading";
import { TopBar } from "@/components/layout/TopBar";
import { ScrapButton } from "@/components/ui/ScrapButton";
import { MemberOnly } from "@/components/ui/FlowLogin";
import { KeywordSearchLink } from "@/components/wf";
import { SectionTitle, TitleText } from "@/components/ui";
import { ScreenView, TrackedLink } from "@/components/analytics/Analytics";
import { shortDate } from "@/lib/home";
import { getEventDetail, type NumberedArticle } from "@/services/repository";
import type { TimelineStepKind } from "@/types/domain";

export const metadata: Metadata = { title: "관련 기사" };

const STEP_LABEL: Record<TimelineStepKind, string> = { start: "발단", selected: "이 사건", change: "전개", now: "현재" };
/** 전체 보기 묶음 순서 */
const KIND_ORDER: TimelineStepKind[] = ["start", "selected", "change", "now"];

/**
 * 12 관련 기사 (Figma 2063:10943): 검색창 + 흐름 제목(heading/small 20), 그 아래 64px 간격으로
 * 단계별 묶음(GUIDE_Action 소제목 + 흰 뉴스 카드). 같은 단계(발단·전개·현재) 기사는 한 묶음에 모은다.
 * 주소: /events/{id}/related[?step=0] — 단계를 고르면(10 '기사 n건 ›') 그 시점의 근거 기사만.
 */
export default function RelatedPage({ params, searchParams }: PageProps<"/events/[id]/related">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ params, searchParams }: Pick<PageProps<"/events/[id]/related">, "params" | "searchParams">) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const detail = await getEventDetail(id);
  if (!detail) notFound();
  const { event, articles } = detail;
  const byId = new Map(articles.map((a) => [a.article.id, a]));

  const raw = Array.isArray(sp.step) ? sp.step[0] : sp.step;
  const stepIndex = raw !== undefined && /^\d+$/.test(raw) && Number(raw) < event.timeline.length ? Number(raw) : null;

  // 단계별 묶음. 전체 보기에서는 한 기사가 여러 단계에 걸리면 처음 나온 단계에만 둔다.
  // 한 단계만 볼 때(?step=)는 그 단계가 인용한 기사를 모두 보여준다 (10 의 '기사 n건'과 같은 수)
  const placed = new Set<string>();
  const stepArticles = (ids: string[], dedupe: Set<string>) =>
    ids.flatMap((aid) => {
      const a = byId.get(aid);
      if (!a || dedupe.has(aid)) return [];
      dedupe.add(aid);
      return [a];
    });
  const stepGroups = event.timeline.map((s, i) => ({
    key: `step-${i}`,
    index: i,
    kind: s.kind,
    title: STEP_LABEL[s.kind],
    articles: stepArticles(s.articleIds, stepIndex === i ? new Set<string>() : placed),
  }));
  const rest = articles.filter((a) => !placed.has(a.article.id));
  let groups: { key: string; title: string; articles: NumberedArticle[] }[];
  if (stepIndex !== null) {
    groups = stepGroups.filter((g) => g.index === stepIndex);
  } else {
    // 전체 보기: 같은 단계 이름(발단·이 사건·전개·현재)끼리 한 묶음으로 모은다. 묶음 안은 타임라인 순서 그대로
    groups = KIND_ORDER.map((kind) => ({
      key: `kind-${kind}`,
      title: STEP_LABEL[kind],
      articles: stepGroups.filter((g) => g.kind === kind).flatMap((g) => g.articles),
    }));
    if (rest.length) groups.push({ key: "rest", title: "그 밖의 근거", articles: rest });
  }
  groups = groups.filter((g) => g.articles.length > 0);
  const count = groups.reduce((n, g) => n + g.articles.length, 0);

  const flowTitle = event.relatedGroups.length === 1 ? event.relatedGroups[0].title : event.title;
  const here = `/events/${event.id}/related${stepIndex !== null ? `?step=${stepIndex}` : ""}`;

  return (
    <MemberOnly next={here}>
      <ScreenView type="related_flow" industryId={event.industryId} />
      <TopBar back={{ href: `/events/${event.id}`, label: "관련 기사" }} />
      {/* Figma 12: 내용물 슬롯 위 24·직계 간격 64 */}
      <main className="flex flex-1 flex-col gap-8 px-5 pt-6 pb-6">
        <div className="flex flex-col gap-4">
          <KeywordSearchLink href={`/search?industry=${encodeURIComponent(event.industryId)}`} label="검색하기" />
          <TitleText as="h2">{flowTitle}</TitleText>
          <p className={stepIndex !== null ? "-mt-2 t-body-sm text-ink-2" : "sr-only"}>
            {stepIndex !== null
              ? `${groups[0]?.title ?? STEP_LABEL[event.timeline[stepIndex].kind]} 시점의 근거 기사만 보여줘요.`
              : `근거 기사 ${count}건`}
          </p>
        </div>
        {groups.length === 0 ? (
          <p className="rounded-md bg-card p-4 t-body-sm text-ink-2 shadow-default">아직 연결된 기사가 없어요.</p>
        ) : (
          groups.map((g, gi) => (
            <section key={g.key} aria-labelledby={g.key} className="relative flex flex-col gap-4">
              <SectionTitle id={g.key}>{g.title}</SectionTitle>
              <ul className="flex flex-col gap-4">
                {g.articles.map((a) => (
                  <Item key={a.article.id} a={a} eventId={event.id} from={here} step={stepIndex !== null} />
                ))}
              </ul>
              {/* Figma 2199:30324 IMG_NewsDecor: 마지막 묶음 오른쪽 아래 놀란 두더지 55×75 (묶음 끝보다 6px 위에서 시작) */}
              {gi === groups.length - 1 && (
                <Image
                  src="/figma/D/mole-surprised.webp"
                  alt=""
                  aria-hidden
                  width={55}
                  height={75}
                  className="pointer-events-none absolute right-0 -bottom-[69px] select-none"
                />
              )}
            </section>
          ))
        )}
      </main>
    </MemberOnly>
  );
}

/**
 * NEWS_SummaryCard 흰색 (Figma 12): 안쪽 12·줄 간격 12·모서리 8·그림자.
 * 첫 줄 날짜(caption 12 보조색) · 오른쪽 북마크(스크랩), 제목 heading/xsmall 18(기사 링크), '사건 관련성 · …' caption 12.
 */
function Item({ a, eventId, from, step }: { a: NumberedArticle; eventId: string; from: string; step: boolean }) {
  const { article } = a;
  return (
    <li className="flex flex-col gap-3 rounded-md bg-card p-3 shadow-default">
      <div className="flex items-center justify-between gap-3">
        <span className="t-caption text-ink-2">
          <span className="sr-only">[{a.number}] {article.publisher}, </span>
          {shortDate(article.publishedAt)}
        </span>
        <ScrapButton
          label="스크랩"
          className="-my-1 text-link!"
          content={{
            kind: "article",
            key: `article:${article.id}`,
            title: article.title,
            body: article.fact,
            meta: `${article.publisher} · ${shortDate(article.publishedAt)}`,
            eventId: null,
            articleId: article.id,
            url: article.url,
            basisDate: null,
            aiSummary: article.aiSummary,
            parts: articleParts(article),
            sources: [a.number],
          }}
        />
      </div>
      <TrackedLink
        href={`/articles/${article.id}?from=${encodeURIComponent(from)}`}
        select={{ kind: "article", id: article.id, origin: step ? "timeline_step" : "sources", eventId }}
        className="t-heading-xs text-ink active:text-action-pressed"
      >
        {article.title}
      </TrackedLink>
      <p className="t-caption text-ink">{a.relevance ? `사건 관련성 · ${a.relevance}` : article.publisher}</p>
    </li>
  );
}
