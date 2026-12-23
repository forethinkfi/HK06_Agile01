import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { io } from "next/cache";
import { PageLoading } from "@/components/layout/PageLoading";
import { ScreenView } from "@/components/analytics/Analytics";
import { IfMember } from "@/components/ui/FlowLogin";
import { BriefingView } from "@/features/timeline/BriefingView";
import { BRIEFING_SIZE, daysSince, firstSentence, newsAge } from "@/lib/briefing";
import { shortDate } from "@/lib/home";
import { seoulToday } from "@/lib/today";
import { getArticleList, getIndustryOrDefault } from "@/services/repository";

export const metadata: Metadata = { title: "브리핑" };

const PARTS = [
  { key: "fact", label: "사실" },
  { key: "context", label: "맥락" },
  { key: "impact", label: "영향" },
] as const;

/** 브리핑: 관심 산업의 최신 기사 3건. 월별 뉴스 맨 위 알림에서 온다. 주소: /briefing?industry=ai */
export default function BriefingPage({ searchParams }: PageProps<"/briefing">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ searchParams }: Pick<PageProps<"/briefing">, "searchParams">) {
  const sp = await searchParams;
  const industry = await getIndustryOrDefault((Array.isArray(sp.industry) ? sp.industry[0] : sp.industry) ?? null);
  if (!industry) notFound();
  const { articles } = await getArticleList(industry.id, BRIEFING_SIZE);
  // 오늘 날짜는 요청마다 읽는다 (프리렌더에 굳히지 않는다)
  await io();
  const today = seoulToday();
  return (
    <>
      <IfMember>
        <ScreenView type="briefing" industryId={industry.id} />
      </IfMember>
      <BriefingView
        industry={industry}
        aiSummary={articles.some((a) => a.aiSummary)}
        items={articles.map((a) => ({
          id: a.id,
          title: a.title,
          publisher: a.publisher,
          age: newsAge(a.publishedAt, today),
          fresh: [0, 1].includes(daysSince(a.publishedAt, today)),
          date: shortDate(a.publishedAt),
          parts: PARTS.flatMap(({ key, label }) => {
            const text = a[key];
            return text ? [{ label, text: firstSentence(text) }] : [];
          }),
        }))}
      />
    </>
  );
}
