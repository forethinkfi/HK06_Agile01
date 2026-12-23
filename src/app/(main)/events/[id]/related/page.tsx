import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageLoading } from "@/components/layout/PageLoading";
import { TopBar } from "@/components/layout/TopBar";
import { ScrapButton } from "@/components/ui/ScrapButton";
import { MemberOnly } from "@/components/ui/FlowLogin";
import { SearchIconLink } from "@/components/wf";
import { SectionTitle } from "@/components/ui";
import { ScreenView, TrackedLink } from "@/components/analytics/Analytics";
import { shortDate } from "@/lib/home";
import { getEventDetail, type NumberedArticle } from "@/services/repository";
import type { TimelineStepKind } from "@/types/domain";

export const metadata: Metadata = { title: "관련 기사" };

const STEP_LABEL: Record<TimelineStepKind, string> = { start: "발단", selected: "이 사건", change: "전개", now: "현재" };

/**
 * 12 관련 기사 (와이어프레임 v2): 사건의 근거 기사를 타임라인 단계별로 묶는다.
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
  let groups = event.timeline.map((s, i) => ({
    key: `step-${i}`,
    index: i,
    title: STEP_LABEL[s.kind],
    articles: stepArticles(s.articleIds, stepIndex === i ? new Set<string>() : placed),
  }));
  const rest = articles.filter((a) => !placed.has(a.article.id));
  if (stepIndex !== null) groups = groups.filter((g) => g.index === stepIndex);
  else if (rest.length) groups.push({ key: "rest", index: -1, title: "그 밖의 근거", articles: rest });
  groups = groups.filter((g) => g.articles.length > 0);
  const count = groups.reduce((n, g) => n + g.articles.length, 0);

  const flowTitle = event.relatedGroups.length === 1 ? event.relatedGroups[0].title : event.title;
  const here = `/events/${event.id}/related${stepIndex !== null ? `?step=${stepIndex}` : ""}`;

  return (
    <MemberOnly next={here}>
      <ScreenView type="related_flow" industryId={event.industryId} />
      <TopBar
        back={{ href: `/events/${event.id}`, label: "관련 기사" }}
        right={
          <>
            <span className="t-label-sm text-link">{count}건</span>
            <SearchIconLink href={`/search?industry=${encodeURIComponent(event.industryId)}`} />
          </>
        }
      />
      <main className="flex flex-1 flex-col px-5 pt-6">
        <h1 className="t-lead">{flowTitle}</h1>
        {stepIndex !== null && (
          <p className="mt-2 t-body-sm text-ink-2">{groups[0]?.title ?? STEP_LABEL[event.timeline[stepIndex].kind]} 시점의 근거 기사만 보여줘요.</p>
        )}
        {groups.length === 0 ? (
          <p className="mt-8 rounded-md bg-card p-4 t-body-sm text-ink-2 shadow-default">아직 연결된 기사가 없어요.</p>
        ) : (
          groups.map((g) => (
            <section key={g.key} aria-labelledby={g.key} className="mt-12 first-of-type:mt-8">
              <SectionTitle id={g.key}>{g.title}</SectionTitle>
              <ul className="mt-6 flex flex-col gap-3">
                {g.articles.map((a) => (
                  <Item key={a.article.id} a={a} eventId={event.id} from={here} step={stepIndex !== null} />
                ))}
              </ul>
            </section>
          ))
        )}
        <div className="h-6" />
      </main>
    </MemberOnly>
  );
}

function Item({ a, eventId, from, step }: { a: NumberedArticle; eventId: string; from: string; step: boolean }) {
  const { article } = a;
  return (
    // 뉴스 카드 '화이트' (v1.15 §10): 흰 패널·모서리 8·안쪽 12, 번호·제목, 매체·날짜와 스크랩
    <li className="flex flex-col gap-2 rounded-md bg-card p-3 shadow-default">
      <TrackedLink
        href={`/articles/${article.id}?from=${encodeURIComponent(from)}`}
        select={{ kind: "article", id: article.id, origin: step ? "timeline_step" : "sources", eventId }}
        className="t-heading-section active:text-action-pressed"
      >
        <span className="text-link">[{a.number}]</span> {article.title}
      </TrackedLink>
      <div className="flex items-center justify-between gap-3">
        <span className="t-caption text-ink-2">
          {article.publisher} · {shortDate(article.publishedAt)}
        </span>
        <ScrapButton
          label="스크랩"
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
            sources: [a.number],
          }}
        />
      </div>
    </li>
  );
}
