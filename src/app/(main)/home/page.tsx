import { Suspense } from "react";
import { HomeView, type HomeData } from "@/features/home/HomeView";
import { PageLoading } from "@/components/layout/PageLoading";
import { getHighlights, getLatestNews, getRecentNews, getTimeline, listIndustries } from "@/services/repository";

/** 03 홈 · 산업 흐름 / 03-0 홈 · 전체 산업. 어느 쪽을 보일지는 기기에 저장된 관심 산업으로 정한다 */
export default function HomePage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <Content />
    </Suspense>
  );
}

async function Content() {
  const industries = await listIndustries();
  const flows = await Promise.all(
    industries.map(async (i) => {
      const [highlights, months, latest] = await Promise.all([getHighlights(i.id), getTimeline(i.id), getLatestNews(i.id, 5)]);
      const count = months.reduce((n, m) => n + m.events.length + m.moreEvents.length, 0);
      return {
        id: i.id,
        highlights,
        latest,
        summary: months.length ? { first: months[0].month, last: months[months.length - 1].month, count } : null,
      };
    }),
  );
  const data: HomeData = {
    industries,
    highlights: Object.fromEntries(flows.map((f) => [f.id, f.highlights])),
    flowSummary: Object.fromEntries(flows.map((f) => [f.id, f.summary])),
    latestNews: Object.fromEntries(flows.map((f) => [f.id, f.latest])),
    recentNews: await getRecentNews(),
  };
  return <HomeView data={data} />;
}
