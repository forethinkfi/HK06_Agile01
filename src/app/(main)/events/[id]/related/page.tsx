import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageLoading } from "@/components/layout/PageLoading";
import { BackLink } from "@/components/layout/BackLink";
import { ArticleCard } from "@/components/ArticleCard";
import { Notice } from "@/components/ui";
import { eventMonth, yearMonthLabel } from "@/lib/flow";
import { getIndustry, getRelated } from "@/services/repository";

export const metadata: Metadata = { title: "관련 뉴스 흐름" };

/** 사건 ③ 관련 뉴스 흐름: 관련 기사를 큰 흐름 몇 개로 묶는다. 흐름 사이의 원인 관계는 쓰지 않는다 */
export default function RelatedPage({ params }: PageProps<"/events/[id]/related">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: Pick<PageProps<"/events/[id]/related">, "params">) {
  const { id } = await params;
  const related = await getRelated(id);
  if (!related) notFound();
  const { event, groups } = related;
  const industry = await getIndustry(event.industryId);

  return (
    <>
      <header className="sticky top-0 z-20 flex h-14 items-center bg-paper/95 px-2 backdrop-blur">
        <BackLink href={`/events/${event.id}`} label="사건으로" />
      </header>
      <main className="flex flex-1 flex-col gap-6 px-5 pb-12">
        <div className="flex flex-col gap-1">
          <p className="t-label-md text-ink-2">
            {yearMonthLabel(eventMonth(event))} · {industry?.name}
          </p>
          <h1 className="t-heading-sm">{event.title}</h1>
          <p className="mt-1 t-body-sm text-ink-2">
            관련 뉴스를 큰 흐름으로 묶었어요. 기사를 누르면 사실·맥락·영향을 볼 수 있어요.
          </p>
        </div>
        {groups.length === 0 ? (
          <Notice>아직 확인된 후속 기사가 없어요.</Notice>
        ) : (
          groups.map((g, i) => (
            <section key={g.title} className="flex flex-col gap-2" aria-labelledby={`group-${i}`}>
              <h2 id={`group-${i}`} className="t-heading-section">
                {"①②③④⑤⑥⑦⑧⑨"[i] ?? `${i + 1}.`} {g.title}
              </h2>
              <p className="t-body-sm text-ink-2">{g.description}</p>
              <ul className="flex flex-col gap-px">
                {g.articles.map((a) => (
                  <li key={a.id}>
                    <ArticleCard article={a} from={`/events/${event.id}/related`} />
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
