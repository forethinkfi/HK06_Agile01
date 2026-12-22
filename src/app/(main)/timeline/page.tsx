import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { io } from "next/cache";
import { PageLoading } from "@/components/layout/PageLoading";
import { ScreenView } from "@/components/analytics/Analytics";
import { IfMember } from "@/components/ui/FlowLogin";
import { IndustryHome } from "@/features/timeline/IndustryHome";
import { eventUpdates, eventsByMonth, pickMonth, selectableMonths } from "@/lib/home";
import { seoulToday } from "@/lib/today";
import { getDataset } from "@/services/dataset";
import { getIndustryOrDefault, listIndustries } from "@/services/repository";

export const metadata: Metadata = { title: "산업 흐름" };

/**
 * 관심 산업 홈 (와이어프레임 v2 03·04·08·13~16). 하단 탭 '산업 흐름'의 첫 화면.
 * 주소: /timeline?industry=ai&month=2026-11
 * 달 목록·사건·놓친 소식 후보를 한 번에 내려보내고, 달 바꾸기와 방문 기록은 화면에서 처리한다.
 */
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
  const requested = one(sp.industry);
  const industry = await getIndustryOrDefault(requested);
  if (!industry) notFound();

  const ds = await getDataset();
  const events = ds.events.filter((e) => e.industryId === industry.id);
  const byMonth = eventsByMonth(events, ds.articles);
  // 오늘 날짜는 요청마다 읽는다 (프리렌더에 굳히지 않는다)
  await io();
  const months = selectableMonths(seoulToday());
  const initialMonth = pickMonth(months, Object.keys(byMonth), one(sp.month));

  return (
    <>
      {/* 비회원은 01 로 돌아가므로 이 화면 조회를 세지 않는다 */}
      <IfMember>
        <ScreenView type="timeline" industryId={industry.id} flowYear={initialMonth.slice(0, 4)} />
      </IfMember>
      <IndustryHome
        data={{
          industry,
          industries: await listIndustries(),
          industryFromUrl: requested === industry.id,
          months,
          initialMonth,
          byMonth,
          updates: eventUpdates(events),
        }}
      />
    </>
  );
}
