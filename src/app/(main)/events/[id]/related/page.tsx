import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageLoading } from "@/components/layout/PageLoading";
import { TopBar, headerAsideClass } from "@/components/layout/TopBar";
import { ScrapButton } from "@/components/ui/ScrapButton";
import { MemberOnly } from "@/components/ui/FlowLogin";
import { SearchIconLink } from "@/components/wf";
import { ScreenView, TrackedLink } from "@/components/analytics/Analytics";
import { shortDate } from "@/lib/home";
import { getEventDetail, type NumberedArticle } from "@/services/repository";
import type { TimelineStepKind } from "@/types/domain";

export const metadata: Metadata = { title: "관련 기사" };

const STEP_LABEL: Record<TimelineStepKind, string> = { start: "시작", selected: "이 사건", change: "전개", now: "현재" };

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
            <span className={headerAsideClass}>{count}건</span>
            <SearchIconLink href={`/search?industry=${encodeURIComponent(event.industryId)}`} />
          </>
        }
      />
      <main className="flex flex-1 flex-col px-5 pt-9">
        <h1 className="t-screen">{flowTitle}</h1>
        {stepIndex !== null && (
          <p className="mt-2 t-small text-ink-2">{groups[0]?.title ?? STEP_LABEL[event.timeline[stepIndex].kind]} 시점의 근거 기사만 보여줘요.</p>
        )}
        {groups.length === 0 ? (
          <p className="py-8 t-text text-ink-2">아직 연결된 기사가 없어요.</p>
        ) : (
          groups.map((g) => (
            <section key={g.key} aria-labelledby={g.key} className="border-b border-line pt-[47px] pb-[22px] first-of-type:pt-[38px]">
              <h2 id={g.key} className="t-item-lg">
                {g.title}
              </h2>
              <ul className="mt-[19px] flex flex-col gap-6">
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
    <li className="flex flex-col">
      <TrackedLink
        href={`/articles/${article.id}?from=${encodeURIComponent(from)}`}
        select={{ kind: "article", id: article.id, origin: step ? "timeline_step" : "sources", eventId }}
        className="t-item-md active:opacity-60"
      >
        [{a.number}]&nbsp;&nbsp;{article.title}
        <span aria-hidden>&nbsp;&nbsp;›</span>
      </TrackedLink>
      <div className="mt-[19px] flex items-center justify-between gap-3">
        <span className="t-text text-ink-2">
          {article.publisher}
          <span aria-hidden>&nbsp;&nbsp;·&nbsp;&nbsp;</span>
          {shortDate(article.publishedAt)}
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
