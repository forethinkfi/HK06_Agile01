/**
 * 흐름·검색 계산 (순수 함수).
 * 프레임워크 import 가 없어야 node --test 로 바로 검사할 수 있다.
 */
import type {
  Article,
  EventArticleLink,
  IssueEvent,
  TimelineEventItem,
  TimelineMonth,
} from "../types/domain.ts";

/** 달마다 기본으로 보여줄 사건 수 (PRD FR-02, 가설) */
export const EVENTS_PER_MONTH = 3;

/** 서비스가 보여주는 기간 (YYYY-MM). 이 밖의 사건은 흐름에 넣지 않는다 */
export const PERIOD_START = "2025-01";
export const PERIOD_END = "2026-12";

/** 기간 안의 모든 달 (드롭다운 선택지) */
export function periodMonths(start = PERIOD_START, end = PERIOD_END): string[] {
  const out: string[] = [];
  let y = Number(start.slice(0, 4));
  let m = Number(start.slice(5, 7));
  for (;;) {
    const ym = `${y}-${String(m).padStart(2, "0")}`;
    if (ym > end) return out;
    out.push(ym);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
}

/** 기간 선택값 정리: 서비스 기간 안으로 맞추고, 시작이 끝보다 늦으면 바꾼다 */
export function normalizeRange(from?: string | null, to?: string | null): { from: string | null; to: string | null } {
  const clamp = (v?: string | null) =>
    v ? (v < PERIOD_START ? PERIOD_START : v > PERIOD_END ? PERIOD_END : v) : null;
  let f = clamp(from);
  let t = clamp(to);
  if (f && t && f > t) [f, t] = [t, f];
  return { from: f, to: t };
}

/** 사건이 속한 달 YYYY-MM. 발생일을 모르면 보도일 기준 */
export function eventMonth(e: Pick<IssueEvent, "occurredAt" | "datePrecision" | "reportedAt">): string {
  const date = e.datePrecision === "unknown" ? e.reportedAt : e.occurredAt;
  return date.slice(0, 7);
}

/** YYYY-MM 이 [from, to] 안에 있는지 (둘 다 포함, 비어 있으면 제한 없음) */
export function inRange(month: string, from?: string | null, to?: string | null): boolean {
  if (from && month < from) return false;
  if (to && month > to) return false;
  return true;
}

/**
 * 게시된 사건을 달별로 묶는다.
 * - 사건이 없는 달은 만들지 않는다.
 * - 달 안에서는 displayOrder 순, 앞의 3개만 events, 나머지는 moreEvents.
 */
export function groupByMonth(
  events: IssueEvent[],
  opts: { from?: string | null; to?: string | null; perMonth?: number } = {},
): TimelineMonth[] {
  const perMonth = opts.perMonth ?? EVENTS_PER_MONTH;
  // 기간을 고르지 않아도 서비스 기간(2025.01–2026.12) 안의 사건만
  const from = opts.from ?? PERIOD_START;
  const to = opts.to ?? PERIOD_END;
  const byMonth = new Map<string, IssueEvent[]>();
  for (const e of events) {
    if (e.status === "withdrawn") continue;
    const m = eventMonth(e);
    if (!inRange(m, from, to)) continue;
    const list = byMonth.get(m) ?? [];
    list.push(e);
    byMonth.set(m, list);
  }
  return [...byMonth.keys()].sort().map((month) => {
    const items = byMonth
      .get(month)!
      .sort((a, b) => a.displayOrder - b.displayOrder || a.occurredAt.localeCompare(b.occurredAt))
      .map(toTimelineItem);
    return {
      month,
      events: items.slice(0, perMonth),
      moreEvents: items.slice(perMonth),
      hasMore: items.length > perMonth,
    };
  });
}

export function toTimelineItem(e: IssueEvent): TimelineEventItem {
  return {
    id: e.id,
    title: e.title,
    occurredAt: e.occurredAt,
    datePrecision: e.datePrecision,
    reportedAt: e.reportedAt,
    displayOrder: e.displayOrder,
    articleCount: e.articles.length,
  };
}

/** 사건 기사의 근거 번호 (1부터). 사건 기사 목록 순서가 곧 번호 */
export function sourceNumbers(event: Pick<IssueEvent, "articles">, articleIds: string[]): number[] {
  return articleIds
    .map((id) => event.articles.findIndex((l) => l.articleId === id) + 1)
    .filter((n) => n > 0);
}

/**
 * PRD FR-03: 직접 근거 기사가 먼저, 같은 조건이면 최신 보도가 먼저.
 * 같은 날짜면 원래 근거 번호 순.
 */
export function orderEventArticles<T extends { link: EventArticleLink; article: Article; number: number }>(
  items: T[],
): T[] {
  return [...items].sort(
    (a, b) =>
      Number(b.link.isDirect) - Number(a.link.isDirect) ||
      b.article.publishedAt.localeCompare(a.article.publishedAt) ||
      a.number - b.number,
  );
}

/** "n월 기사만 보기": 사건이 속한 달에 나온 기사만 */
export function isInEventMonth(event: IssueEvent, article: Article): boolean {
  return article.publishedAt.slice(0, 7) === eventMonth(event);
}

/** 검색어 정규화: 앞뒤 공백 제거, 소문자, 연속 공백 하나로 */
export function normalizeQuery(q: string): string {
  return q.trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * 키워드 검색 (PRD FR-10).
 * 기사 제목·요약(사실·맥락·영향)과, 기사가 연결된 사건명에서 찾는다.
 * 기본 범위는 선택한 산업, industryId 가 null 이면 전체 산업.
 * 결과는 사건의 직접 근거 기사 먼저, 같으면 최신 순.
 */
export function searchArticles(
  query: string,
  articles: Article[],
  events: IssueEvent[],
  industryId: string | null,
  range: { from?: string | null; to?: string | null } = {},
): Article[] {
  const q = normalizeQuery(query);
  // 키워드도 기간도 없으면 찾지 않는다. 기간만 고르면 그 기간의 기사를 보여준다
  if (!q && !range.from && !range.to) return [];
  const terms = q ? q.split(" ") : [];
  const eventTitlesByArticle = new Map<string, string[]>();
  const directIds = new Set<string>();
  for (const e of events) {
    if (e.status === "withdrawn") continue;
    for (const l of e.articles) {
      const list = eventTitlesByArticle.get(l.articleId) ?? [];
      list.push(e.title);
      eventTitlesByArticle.set(l.articleId, list);
      if (l.isDirect) directIds.add(l.articleId);
    }
  }
  return articles
    .filter((a) => industryId === null || a.industryId === industryId)
    .filter((a) => inRange(a.publishedAt.slice(0, 7), range.from, range.to))
    .filter((a) => {
      const haystack = [a.title, a.fact, a.context, a.impact, ...(eventTitlesByArticle.get(a.id) ?? [])]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return terms.every((t) => haystack.includes(t));
    })
    .sort(
      (a, b) =>
        Number(directIds.has(b.id)) - Number(directIds.has(a.id)) ||
        b.publishedAt.localeCompare(a.publishedAt),
    );
}

/** YYYY-MM-DD → 2026.01.15 */
export function formatDate(date: string): string {
  return date.replaceAll("-", ".");
}

/** YYYY-MM → "1월" */
export function monthLabel(month: string): string {
  return `${Number(month.slice(5, 7))}월`;
}

/** YYYY-MM → "2026년 1월" */
export function yearMonthLabel(month: string): string {
  return `${month.slice(0, 4)}년 ${Number(month.slice(5, 7))}월`;
}

/** YYYY-MM → "26.01" */
export function shortMonth(month: string): string {
  return `${month.slice(2, 4)}.${month.slice(5, 7)}`;
}
