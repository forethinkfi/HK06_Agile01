import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageLoading } from "@/components/layout/PageLoading";
import Link from "next/link";
import { Notice, SectionTitle, TitlePanel } from "@/components/ui";
import { SearchBox } from "@/components/SearchBox";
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
import { getHighlights, getIndustry, getTimeline, listIndustries } from "@/services/repository";
import { IndustryHeader, IndustryPicker } from "@/features/timeline/IndustryHeader";
import { ScreenView } from "@/components/analytics/Analytics";
import { flowYearOf } from "@/lib/analytics";

export const metadata: Metadata = { title: "월별 주요 사건" };

/** 04 월별 주요 사건 (04-1 기간 선택, 04-2 기간 적용). 하단 탭 '산업 흐름'의 첫 화면 */
export default function TimelinePage({ searchParams }: PageProps<"/timeline">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Content searchParams={searchParams} />
    </Suspense>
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

  const flowYear = flowYearOf(selection?.years);
  // 가장 큰 변화: 대표 사건 1건 (제목 + 패널). 기사 수는 월별 흐름의 같은 사건에서 가져온다
  const top = (await getHighlights(industryId))[0] ?? null;
  const topCount = top
    ? (await getTimeline(industryId))
        .flatMap((m) => [...m.events, ...m.moreEvents])
        .find((e) => e.id === top.eventId)?.articleCount ?? null
    : null;
  const topYear = top ? `20${top.date.slice(0, 2)}년 ` : "";
  const start = from ?? PERIOD_START;
  const end = to ?? PERIOD_END;

  return (
    <>
      <ScreenView type="timeline" industryId={industry.id} flowYear={flowYear} />
      <IndustryHeader />
      {/* 헤더 아래 첫 요소까지 24px, 본문 구역 사이 32px (v1.7 §07) */}
      <main className="flex flex-1 flex-col gap-8 px-5 pt-6">
        <ScrollRestorer />
        {/* 산업 선택과 검색: 한 그룹, 간격 12px */}
        <div className="flex flex-col gap-3">
          <IndustryPicker industries={await listIndustries()} current={industry} />
          <SearchBox industryId={industry.id} year={selection ? selection.years.join(",") : null} months={selection?.months} />
        </div>

        {top && (
          <section className="flex flex-col gap-4" aria-labelledby="top-change-title">
            <SectionTitle id="top-change-title">{topYear}가장 큰 변화</SectionTitle>
            <TitlePanel title={top.title} count={topCount !== null ? `기사 ${topCount}건` : undefined}>
              <Link
                href={`/events/${top.eventId}`}
                className="flex flex-col gap-1 rounded-md bg-paper p-3 active:opacity-70"
              >
                <span className="t-meta text-ink-3">{top.date}</span>
                <span className="t-body-sm text-ink">{top.summary}</span>
              </Link>
            </TitlePanel>
          </section>
        )}

        <section className="flex flex-col gap-4" aria-labelledby="monthly-title">
          <SectionTitle
            id="monthly-title"
            aside={<MonthPickerUrl variant="text" years={selection?.years ?? []} months={selection?.months ?? []} />}
          >
            월별 주요 사건
          </SectionTitle>
          <p className="-mt-2 t-meta text-ink-2">
            {selection
              ? `${selectionText(selection.years, selection.months)} 사건을 보여줘요.`
              : `${yearMonthLabel(start)} – ${yearMonthLabel(end)} 사건을 보여줘요.`}{" "}
            사건을 누르면 사건 흐름과 그달 기사를 볼 수 있어요.
          </p>

          {months.length === 0 ? (
            <Notice>이 기간에는 기준을 통과한 주요 사건이 없어요.</Notice>
          ) : (
            <ol className="flex flex-col gap-3">
              {months.map((m) => (
                /* 소제목 슬롯 · 배경 O: 흰 표면, 반경 8, 패딩 16, 월 레이블과 목록 사이 16 */
                <li key={m.month} className="flex flex-col gap-4 rounded-md bg-surface p-4">
                  <h2 className="t-heading-section text-link">{yearMonthLabel(m.month)}</h2>
                  <ol className="flex flex-col gap-3">
                    {(() => {
                      // 같은 흐름의 사건은 한 카드로 묶은 뒤, 앞의 3줄만 먼저 보여준다
                      const entries = groupFlows([...m.events, ...m.moreEvents]);
                      const render = (en: (typeof entries)[number], i: number) =>
                        en.kind === "flow" ? (
                          <FlowCard key={`flow:${en.title}`} title={en.title} events={en.events} articleCount={en.articleCount} />
                        ) : (
                          <EventCard
                            key={en.event.id}
                            event={en.event}
                            monthText={yearMonthLabel(m.month)}
                            basisDate={basisOf(en.event.id)}
                            position={i + 1}
                            flowYear={flowYear}
                          />
                        );
                      const first = entries.slice(0, EVENTS_PER_MONTH);
                      const rest = entries.slice(EVENTS_PER_MONTH);
                      return (
                        <>
                          {first.map((en, i) => render(en, i))}
                          {rest.length > 0 && (
                            <MoreEvents
                              count={rest.length}
                              individualCount={rest.filter((en) => en.kind !== "flow").length}
                              industryId={industry.id}
                              flowYear={flowYear}
                              eventMonth={m.month}
                            >
                              {rest.map((en, i) => render(en, EVENTS_PER_MONTH + i))}
                            </MoreEvents>
                          )}
                        </>
                      );
                    })()}
                  </ol>
                </li>
              ))}
            </ol>
          )}
          <p className="t-meta text-ink-3">흐름은 시간 순서만 보여줘요. 앞 사건이 뒤 사건의 원인이라는 뜻은 아니에요.</p>
        </section>
      </main>
    </>
  );
}
