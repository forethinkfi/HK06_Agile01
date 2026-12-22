import "server-only";
import { getDataset } from "./dataset";
import { eventMonth, searchArticles } from "@/lib/flow";
import { eventDate } from "@/lib/home";
import { articlesByMonth, keywordInitialMonth, keywordMonths, keywordSummary, matchEvents } from "@/lib/keyword";
import type { ArticleLite, KeywordEventLite, KeywordSummaryData } from "@/features/search/KeywordViews";
import type { Article } from "@/types/domain";

const lite = (a: Article): ArticleLite => ({ id: a.id, title: a.title, publisher: a.publisher, publishedAt: a.publishedAt });

/** 키워드별 흐름(07)·관련 기사 모아보기(07-F)가 함께 쓰는 검색 결과. industryId 가 null 이면 전체 산업 */
export async function keywordResult(query: string, industryId: string | null, requestedMonth?: string | null) {
  const ds = await getDataset();
  const nameOf = (id: string) => ds.industries.find((i) => i.id === id)?.name ?? "";
  const events = matchEvents(query, ds.events, industryId);
  const articles = searchArticles(query, ds.articles, ds.events, industryId);
  const byMonthArticles = articlesByMonth(articles);
  const eventsByMonth: Record<string, KeywordEventLite[]> = {};
  for (const e of events) {
    (eventsByMonth[eventMonth(e)] ??= []).push({
      id: e.id,
      title: e.title,
      date: eventDate(e),
      summary: e.description,
      industryName: nameOf(e.industryId),
    });
  }
  for (const list of Object.values(eventsByMonth)) list.sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
  const months = keywordMonths([...Object.keys(eventsByMonth), ...Object.keys(byMonthArticles)]);
  const initialMonth = keywordInitialMonth(months, Object.keys(eventsByMonth), requestedMonth);
  const s = keywordSummary(events, ds.articles);
  const summary: KeywordSummaryData | null = events.length
    ? {
        query,
        scopeName: industryId ? nameOf(industryId) : "전체 산업",
        scopeText: s.lines.length < events.length ? `최근 사건 ${s.lines.length}건` : "검색 결과 전체",
        rangeText: rangeLabel(s.lines.map((l) => l.month)),
        lines: s.lines,
        evidence: s.evidence,
      }
    : null;
  return {
    months,
    initialMonth,
    eventsByMonth,
    articlesByMonth: Object.fromEntries(Object.entries(byMonthArticles).map(([m, list]) => [m, list.map(lite)])),
    articleCounts: Object.fromEntries(Object.entries(byMonthArticles).map(([m, list]) => [m, list.length])),
    summary,
  };
}

/** 달 목록의 기간 표기: 2026년 9월~12월, 2025년 11월~2026년 2월, 2026년 1월 */
function rangeLabel(list: string[]): string {
  const ms = [...list].sort();
  const label = (m: string) => `${m.slice(0, 4)}년 ${Number(m.slice(5, 7))}월`;
  const [a, b] = [ms[0], ms[ms.length - 1]];
  if (!a) return "";
  if (a === b) return label(a);
  return a.slice(0, 4) === b.slice(0, 4) ? `${label(a)}~${Number(b.slice(5, 7))}월` : `${label(a)}~${label(b)}`;
}
