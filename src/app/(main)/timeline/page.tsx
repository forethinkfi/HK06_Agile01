import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { TopBar } from "@/components/layout/TopBar";
import { PageLoading } from "@/components/layout/PageLoading";
import { Notice } from "@/components/ui";
import { EventCard, FlowCard, MoreEvents, ScrollRestorer } from "@/features/timeline/FlowClient";
import { MonthPickerUrl } from "@/components/MonthPickerUrl";
import {
  EVENTS_PER_MONTH,
  groupFlows,
  normalizeRange,
  parseMonthSelection,
  selectionText,
  PERIOD_END,
  PERIOD_START,
  yearMonthLabel,
} from "@/lib/flow";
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
  const { from, to } = normalizeRange(monthParam(one(sp.from)) ?? null, monthParam(one(sp.to)) ?? null);

  const industry = await getIndustry(industryId);
  if (!industry) notFound();
  // 연도 + 여러 달 선택 (year=2026&m=01,03). 이전 주소의 from·to 도 계속 받는다
  const selection = parseMonthSelection(one(sp.year), one(sp.m));
  const months = await getTimeline(industryId, from, to, selection?.list ?? null);
  const ds = await getDataset();
  const basisOf = (id: string) => ds.events.find((e) => e.id === id)?.basisDate ?? null;

  const start = from ?? PERIOD_START;
  const end = to ?? PERIOD_END;

  return (
    <main className="flex flex-1 flex-col px-5 pb-12">
      <ScrollRestorer />
      <h1 className="py-2 t-heading-xs">{industry.name} 월별 주요 사건</h1>
      <MonthPickerUrl years={selection?.years ?? []} months={selection?.months ?? []} />
      <p className="mt-3 t-body-sm text-ink-2">
        {selection
          ? `${selectionText(selection.years, selection.months)} 사건을 보여줘요`
          : `${yearMonthLabel(start)} – ${yearMonthLabel(end)} 사건을 보여줘요`}
      </p>
      <p className="mt-1 mb-5 t-body-sm text-ink-2">사건을 누르면 사건 흐름과 그달 기사를 볼 수 있어요.</p>

      {months.length === 0 ? (
        <Notice>이 기간에는 기준을 통과한 주요 사건이 없어요.</Notice>
      ) : (
        <ol className="relative flex flex-col gap-6 border-l-2 border-neutral-300 pl-4">
          {months.map((m) => (
            <li key={m.month} className="flex flex-col gap-2">
              <h2 className="relative t-heading-section">
                <span aria-hidden className="absolute top-2 -left-[23px] size-3 rounded-full bg-action" />
                {yearMonthLabel(m.month)}
              </h2>
              {(() => {
                // 같은 흐름의 사건은 한 카드로 묶은 뒤, 앞의 3줄만 먼저 보여준다
                const entries = groupFlows([...m.events, ...m.moreEvents]);
                const render = (en: (typeof entries)[number]) =>
                  en.kind === "flow" ? (
                    <FlowCard key={`flow:${en.title}`} title={en.title} events={en.events} articleCount={en.articleCount} />
                  ) : (
                    <EventCard
                      key={en.event.id}
                      event={en.event}
                      monthText={yearMonthLabel(m.month)}
                      basisDate={basisOf(en.event.id)}
                    />
                  );
                const first = entries.slice(0, EVENTS_PER_MONTH);
                const rest = entries.slice(EVENTS_PER_MONTH);
                return (
                  <>
                    {first.map(render)}
                    {rest.length > 0 && <MoreEvents count={rest.length}>{rest.map(render)}</MoreEvents>}
                  </>
                );
              })()}
            </li>
          ))}
        </ol>
      )}
      <p className="mt-6 t-caption text-ink-3">흐름은 시간 순서만 보여줘요. 앞 사건이 뒤 사건의 원인이라는 뜻은 아니에요.</p>
    </main>
  );
}
