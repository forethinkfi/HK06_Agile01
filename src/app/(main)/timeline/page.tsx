import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { TopBar } from "@/components/layout/TopBar";
import { PageLoading } from "@/components/layout/PageLoading";
import { Notice } from "@/components/ui";
import { EventCard, MoreEvents, PeriodPicker, ScrollRestorer } from "@/features/timeline/FlowClient";
import { monthLabel } from "@/lib/flow";
import { monthParam } from "@/lib/http";
import { getDataset } from "@/services/dataset";
import { getIndustry, getTimeline } from "@/services/repository";

export const metadata: Metadata = { title: "월별 주요 사건" };

/** 04 월별 주요 사건 (04-1 기간 선택, 04-2 기간 적용) */
export default function TimelinePage({ searchParams }: PageProps<"/timeline">) {
  return (
    <>
      <TopBar back={{ href: "/", label: "월별 주요 사건" }} />
      <Suspense fallback={<PageLoading />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Content({ searchParams }: Pick<PageProps<"/timeline">, "searchParams">) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;
  const industryId = one(sp.industry) ?? "semiconductor";
  // 잘못된 형식이면 기간 제한 없이 보여준다
  const from = monthParam(one(sp.from)) ?? null;
  const to = monthParam(one(sp.to)) ?? null;

  const industry = await getIndustry(industryId);
  if (!industry) notFound();
  const months = await getTimeline(industryId, from, to);
  const ds = await getDataset();
  const basisOf = (id: string) => ds.events.find((e) => e.id === id)?.basisDate ?? null;

  const ranged = from && to;
  const label = ranged ? `${from.slice(2).replace("-", ".")}–${to.slice(5)}` : "2026년";

  return (
    <main className="flex flex-1 flex-col px-5 pb-12">
      <ScrollRestorer />
      <div className="flex items-center justify-between gap-3 py-2">
        <h1 className="t-heading-xs">
          2026년 {industry.name}
          <br />
          월별 주요 사건
        </h1>
        <PeriodPicker from={from} to={to} label={label} />
      </div>
      {ranged && (
        <p className="t-body-sm text-ink-2">
          2026년 {monthLabel(from)} – {monthLabel(to)} 사건만 보여줘요
        </p>
      )}
      <p className="mt-1 mb-5 t-body-sm text-ink-2">사건을 누르면 사건 흐름과 그달 기사를 볼 수 있어요.</p>

      {months.length === 0 ? (
        <Notice>이 기간에는 기준을 통과한 주요 사건이 없어요.</Notice>
      ) : (
        <ol className="relative flex flex-col gap-6 border-l-2 border-neutral-300 pl-4">
          {months.map((m) => (
            <li key={m.month} className="flex flex-col gap-2">
              <h2 className="relative t-heading-section">
                <span aria-hidden className="absolute top-2 -left-[23px] size-3 rounded-full bg-action" />
                {monthLabel(m.month)}
              </h2>
              {m.events.map((e) => (
                <EventCard key={e.id} event={e} monthText={monthLabel(m.month)} basisDate={basisOf(e.id)} />
              ))}
              {m.hasMore && (
                <MoreEvents count={m.moreEvents.length}>
                  {m.moreEvents.map((e) => (
                    <EventCard key={e.id} event={e} monthText={monthLabel(m.month)} basisDate={basisOf(e.id)} />
                  ))}
                </MoreEvents>
              )}
            </li>
          ))}
        </ol>
      )}
      <p className="mt-6 t-caption text-ink-3">흐름은 시간 순서만 보여줘요. 앞 사건이 뒤 사건의 원인이라는 뜻은 아니에요.</p>
    </main>
  );
}
