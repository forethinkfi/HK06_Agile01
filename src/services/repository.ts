import "server-only";
import { getDataset } from "./dataset";
import {
  groupByMonth,
  isInEventMonth,
  orderEventArticles,
  searchArticles,
  sourceNumbers,
  eventMonth,
  PERIOD_END,
} from "@/lib/flow";
import type { Article, EventArticleLink, Industry, IssueEvent, TimelineMonth } from "@/types/domain";

/**
 * 화면과 내부 API(/api/...)가 함께 쓰는 데이터 읽기.
 * 서버 컴포넌트는 이 함수를 바로 부르고, Route Handler 는 이 함수의 결과를 JSON 으로 돌려준다.
 */

export async function listIndustries() {
  return (await getDataset()).industries;
}

export async function getIndustry(id: string) {
  return (await getDataset()).industries.find((i) => i.id === id) ?? null;
}

/** 처음 보여줄 산업. 데이터 주제가 AI 라서 AI 가 기본이다 */
export const DEFAULT_INDUSTRY_ID = "ai";

/** 주소의 산업. 없거나 이제 쓰지 않는 id 면 기본 산업, 그것도 없으면 흐름이 있는 첫 산업 */
/** 관심 산업 홈의 '전체 산업' (산업 드롭다운 첫 항목). 주소는 ?industry=all */
export const ALL_INDUSTRIES: Industry = { id: "all", name: "전체", hasFlow: true };

/** 이 산업 범위에 드는지. 전체 산업이면 모든 산업 */
export function inIndustry(scopeId: string, industryId: string) {
  return scopeId === ALL_INDUSTRIES.id || scopeId === industryId;
}

/** 산업 하나, 또는 id 가 'all' 이면 전체 산업 */
export async function getIndustryScope(id?: string | null) {
  if (id === ALL_INDUSTRIES.id) return ALL_INDUSTRIES;
  return getIndustryOrDefault(id);
}

export async function getIndustryOrDefault(id?: string | null) {
  const { industries } = await getDataset();
  return (
    industries.find((i) => i.id === id) ??
    industries.find((i) => i.id === DEFAULT_INDUSTRY_ID) ??
    industries.find((i) => i.hasFlow) ??
    industries[0] ??
    null
  );
}

export async function getHighlights(industryId: string) {
  const ds = await getDataset();
  const published = new Set(ds.events.filter((e) => e.status !== "withdrawn").map((e) => e.id));
  // 가장 큰 변화의 모든 줄은 게시된 사건과 연결돼야 한다 (FR-04 수용 기준)
  return (ds.highlights[industryId] ?? []).filter((h) => published.has(h.eventId));
}

export async function getTimeline(
  industryId: string,
  from?: string | null,
  to?: string | null,
  months?: string[] | null,
): Promise<TimelineMonth[]> {
  const ds = await getDataset();
  return groupByMonth(
    ds.events.filter((e) => e.industryId === industryId),
    { from, to, months },
  );
}

export interface NumberedArticle {
  number: number;
  link: EventArticleLink;
  article: Article;
  /** 관련성 한 줄. 데이터에 없으면 관련 뉴스 흐름의 묶음 제목 */
  relevance: string | null;
}

export interface EventDetail {
  event: IssueEvent;
  industryName: string;
  month: string;
  /** 근거 번호 순 (번호 [1], [2] ... 의 기준) */
  articles: NumberedArticle[];
  /** 화면 표시 순: 직접 근거 먼저, 같으면 최신 보도 먼저 (FR-03). 번호는 그대로 */
  orderedArticles: NumberedArticle[];
  monthArticles: NumberedArticle[];
}

export async function getEventDetail(id: string): Promise<EventDetail | null> {
  const ds = await getDataset();
  const event = ds.events.find((e) => e.id === id);
  if (!event) return null;
  const articles = numbered(event, ds.articles);
  return {
    event,
    industryName: ds.industries.find((i) => i.id === event.industryId)?.name ?? "",
    month: eventMonth(event),
    articles,
    orderedArticles: orderEventArticles(articles),
    monthArticles: orderEventArticles(articles.filter((a) => isInEventMonth(event, a.article))),
  };
}

function numbered(event: IssueEvent, all: Article[]): NumberedArticle[] {
  return event.articles.flatMap((link, i) => {
    const article = all.find((a) => a.id === link.articleId);
    if (!article) return [];
    const group = event.relatedGroups.find((g) => g.articleIds.includes(link.articleId));
    return [{ number: i + 1, link, article, relevance: link.relevanceNote ?? group?.title ?? null }];
  });
}

/** onlyEventMonth: "n월 기사만 보기" (사건이 속한 달의 기사만) */
export async function getEventArticles(id: string, onlyEventMonth: boolean) {
  const detail = await getEventDetail(id);
  if (!detail) return null;
  return onlyEventMonth ? detail.monthArticles : detail.orderedArticles;
}

export async function getRelated(id: string) {
  const ds = await getDataset();
  const event = ds.events.find((e) => e.id === id);
  if (!event) return null;
  // 같은 연관 흐름(제목이 같은 흐름 하나)에 속한 사건들. 월별 화면의 묶음 카드에서 들어올 때 보여준다
  const flowTitle = event.relatedGroups.length === 1 ? event.relatedGroups[0].title : null;
  const flowEvents = flowTitle
    ? ds.events
        .filter(
          (e) =>
            e.status !== "withdrawn" &&
            e.industryId === event.industryId &&
            e.relatedGroups.length === 1 &&
            e.relatedGroups[0].title === flowTitle,
        )
        .sort((a, b) => a.occurredAt.localeCompare(b.occurredAt) || a.displayOrder - b.displayOrder)
        .map((e) => ({ id: e.id, title: e.title, occurredAt: e.occurredAt }))
    : [];
  return {
    event,
    flowEvents,
    groups: event.relatedGroups.map((g) => ({
      ...g,
      articles: g.articleIds.flatMap((aid) => ds.articles.filter((a) => a.id === aid)),
    })),
  };
}

/** fromEventId: 이 사건의 줄을 눌러 들어왔으면 '흐름에서 보기'도 그 사건으로 */
export async function getArticleDetail(id: string, fromEventId?: string | null) {
  const ds = await getDataset();
  const article = ds.articles.find((a) => a.id === id);
  if (!article) return null;
  const linked = ds.events.filter((e) => e.status !== "withdrawn" && e.articles.some((l) => l.articleId === id));
  const events = linked
    .map((e) => ({ id: e.id, title: e.title, month: eventMonth(e), number: sourceNumbers(e, [id])[0] }));
  // "흐름에서 보기"는 이 기사가 직접 근거인 사건을 우선 고른다
  const from = linked.find((e) => e.id === fromEventId);
  const direct = linked.find((e) => e.articles.some((l) => l.articleId === id && l.isDirect));
  return {
    article,
    industryName: ds.industries.find((i) => i.id === article.industryId)?.name ?? "",
    events,
    flowEventId: from?.id ?? direct?.id ?? events[0]?.id ?? null,
  };
}

export async function search(
  query: string,
  industryId: string | null,
  range: { from?: string | null; to?: string | null; months?: string[] | null } = {},
) {
  const ds = await getDataset();
  return searchArticles(query, ds.articles, ds.events, industryId, range);
}

/** 산업의 최신 기사 (발행일 최신순, 서비스 기간 안) */
export async function getLatestNews(industryId: string, limit = 5) {
  const ds = await getDataset();
  return latestOf(ds.articles, industryId, limit);
}

/** '전체 기사' 탭: 산업의 기사를 최신순으로 (산업과 무관한 기사는 뺀다). total 은 더 보기 판단용 */
export async function getArticleList(industryId: string, limit: number) {
  const ds = await getDataset();
  const all = ds.articles
    .filter((a) => inIndustry(industryId, a.industryId) && !a.offTopic && a.publishedAt.slice(0, 7) <= PERIOD_END)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.id.localeCompare(b.id));
  return { articles: all.slice(0, limit), total: all.length };
}

function latestOf(articles: Article[], industryId: string, limit: number) {
  return articles
    .filter((a) => a.industryId === industryId && a.publishedAt.slice(0, 7) <= PERIOD_END)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.id.localeCompare(b.id))
    .slice(0, limit);
}

/** 전체 산업 홈의 산업별 최근 주요 뉴스. 편집자가 고른 목록(recent_news)이 없으면 최신 기사로 */
export async function getRecentNews(limit = 3) {
  const ds = await getDataset();
  return ds.industries.map((industry) => {
    const picked = (ds.recentNewsIds[industry.id] ?? []).flatMap((id) => ds.articles.filter((a) => a.id === id));
    return { industry, articles: picked.length ? picked : latestOf(ds.articles, industry.id, limit) };
  });
}

/** 데이터 출처 표시용 (목업인지 Supabase 인지) */
export async function getDataSource() {
  return (await getDataset()).source;
}
