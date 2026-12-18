import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { PageLoading } from "@/components/layout/PageLoading";
import { BackLink } from "@/components/layout/BackLink";
import { ArticleCard } from "@/components/ArticleCard";
import { ScreenView, TrackedLink } from "@/components/analytics/Analytics";
import { Notice } from "@/components/ui";
import { eventMonth, formatDate, yearMonthLabel } from "@/lib/flow";
import { safeReturnPath } from "@/lib/http";
import { getIndustry, getRelated } from "@/services/repository";

export const metadata: Metadata = { title: "관련 뉴스 흐름" };

/**
 * 사건 ③ 관련 뉴스 흐름: 관련 기사를 큰 흐름 몇 개로 묶는다. 흐름 사이의 원인 관계는 쓰지 않는다.
 * 월별 화면의 묶음 카드에서 들어오면(from) 같은 흐름의 사건 목록을 먼저 보여주고, 뒤로 가기는 월별 화면으로 간다.
 */
export default function RelatedPage({ params, searchParams }: PageProps<"/events/[id]/related">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ params, searchParams }: Pick<PageProps<"/events/[id]/related">, "params" | "searchParams">) {
  const { id } = await params;
  const sp = await searchParams;
  const related = await getRelated(id);
  if (!related) notFound();
  const { event, groups, flowEvents } = related;
  const industry = await getIndustry(event.industryId);
  const from = safeReturnPath(sp.from);
  const fromFlow = Boolean(from) && flowEvents.length > 1;
  const here = `/events/${event.id}/related${from ? `?from=${encodeURIComponent(from)}` : ""}`;

  return (
    <>
      <ScreenView type="related_flow" industryId={event.industryId} />
      <header className="app-header">
        <BackLink href={from ?? `/events/${event.id}`} label={from ? "월별 주요 사건" : "사건으로"} />
      </header>
      <main className="flex flex-1 flex-col gap-6 px-5 pt-6 pb-12">
        <div className="flex flex-col gap-1">
          <p className="t-label-md text-ink-2">
            {yearMonthLabel(eventMonth(event))} · {industry?.name}
          </p>
          <h1 className="t-heading-sm">{fromFlow ? groups[0]?.title ?? event.title : event.title}</h1>
          <p className="mt-1 t-body-sm text-ink-2">
            관련 뉴스를 큰 흐름으로 묶었어요. 기사를 누르면 사실·맥락·영향을 볼 수 있어요.
          </p>
        </div>

        {flowEvents.length > 1 && (
          <section className="flex flex-col gap-2" aria-labelledby="flow-events">
            <h2 id="flow-events" className="t-heading-section">
              이 흐름의 사건 {flowEvents.length}건
            </h2>
            <ul className="flex flex-col gap-3">
              {flowEvents.map((e) => (
                <li key={e.id}>
                  <TrackedLink
                    href={`/events/${e.id}`}
                    select={{ kind: "event", id: e.id, origin: "related_flow" }}
                    aria-current={e.id === event.id && !fromFlow ? "page" : undefined}
                    className="flex items-center gap-2 bg-surface p-4 active:opacity-70"
                  >
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="t-meta text-ink-3">{formatDate(e.occurredAt)}</span>
                      <span className="t-label-lg">{e.title}</span>
                    </span>
                    <ChevronRight aria-hidden size={18} className="shrink-0 text-ink-3" />
                  </TrackedLink>
                </li>
              ))}
            </ul>
          </section>
        )}

        {groups.length === 0 ? (
          <Notice>아직 확인된 후속 기사가 없어요.</Notice>
        ) : (
          groups.map((g, i) => (
            <section key={g.title} className="flex flex-col gap-2" aria-labelledby={`group-${i}`}>
              <h2 id={`group-${i}`} className="t-heading-section">
                {"①②③④⑤⑥⑦⑧⑨"[i] ?? `${i + 1}.`} {g.title}
              </h2>
              <p className="t-body-sm text-ink-2">{g.description}</p>
              <ul className="flex flex-col gap-3">
                {g.articles.map((a) => (
                  <li key={a.id}>
                    <ArticleCard article={a} from={here} select={{ kind: "article", id: a.id, origin: "related_flow", eventId: event.id }} />
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
        <p className="t-caption text-ink-3">묶음은 주제별로 모은 것이에요. 묶음 사이의 원인 관계를 뜻하지 않아요.</p>
      </main>
    </>
  );
}
