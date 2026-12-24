/**
 * 흐름·검색 계산 (순수 함수).
 * 프레임워크 import 가 없어야 node --test 로 바로 검사할 수 있다.
 */
import type {
  Article,
  EventArticleLink,
  IssueEvent,
  TimelineEntry,
  TimelineEventItem,
  TimelineMonth,
} from "../types/domain.ts";

/** 달마다 기본으로 보여줄 사건 수 (PRD FR-02, 가설) */
export const EVENTS_PER_MONTH = 3;

/** 서비스가 보여주는 기간 (YYYY-MM). 이 밖의 사건은 흐름에 넣지 않는다 */
export const PERIOD_START = "2026-01";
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

/** 서비스 기간에 들어 있는 연도 (YYYY) */
export const PERIOD_YEARS = Array.from(
  { length: Number(PERIOD_END.slice(0, 4)) - Number(PERIOD_START.slice(0, 4)) + 1 },
  (_, i) => String(Number(PERIOD_START.slice(0, 4)) + i),
);

export interface MonthSelectionResult {
  /** 고른 연도 (여러 개) */
  years: string[];
  /** 고른 달 MM (여러 개). 비어 있으면 고른 연도의 전체 달 */
  months: string[];
  /** 실제로 보여줄 달 YYYY-MM 목록 */
  list: string[];
}

/**
 * 주소의 year·m 을 고른 달 목록으로.
 * 예: year=2026&m=01,03 → 1월·3월 2개. 해가 여러 개면 해마다. m 이 없으면 고른 해 전체.
 * year 가 없거나 모두 잘못되면 null(기간 제한 없음). 서비스 기간 밖 달은 뺀다.
 */
export function parseMonthSelection(year?: string | null, m?: string | null): MonthSelectionResult | null {
  const years = (year ?? "")
    .split(",")
    .map((y) => y.trim())
    .filter((y, i, a) => /^\d{4}$/.test(y) && PERIOD_YEARS.includes(y) && a.indexOf(y) === i)
    .sort();
  if (years.length === 0) return null;
  const months = (m ?? "")
    .split(",")
    .map((x) => x.trim().padStart(2, "0"))
    .filter((x, i, a) => /^(0[1-9]|1[0-2])$/.test(x) && a.indexOf(x) === i)
    .sort();
  const all = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0"));
  const list = years
    .flatMap((y) => (months.length ? months : all).map((x) => `${y}-${x}`))
    .filter((ym) => ym >= PERIOD_START && ym <= PERIOD_END);
  if (list.length === 0) return null;
  return { years, months, list };
}

/** 고른 기간을 글로: "2026년 · 1월, 3월" / "2026년 전체" */
export function selectionText(years: string[], months: string[]): string {
  if (years.length === 0) return "";
  const y = [...years].sort().map((x) => `${x}년`).join(", ");
  if (months.length === 0) return `${y} 전체`;
  return `${y} · ${[...months].sort().map((x) => `${Number(x)}월`).join(", ")}`;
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
  opts: { from?: string | null; to?: string | null; perMonth?: number; months?: string[] | null } = {},
): TimelineMonth[] {
  const perMonth = opts.perMonth ?? EVENTS_PER_MONTH;
  // 기간을 고르지 않아도 서비스 기간(2026.01–2026.12) 안의 사건만
  const from = opts.from ?? PERIOD_START;
  const to = opts.to ?? PERIOD_END;
  const byMonth = new Map<string, IssueEvent[]>();
  for (const e of events) {
    if (e.status === "withdrawn") continue;
    const m = eventMonth(e);
    if (!inRange(m, from, to)) continue;
    if (opts.months && !opts.months.includes(m)) continue;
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
  // 흐름 묶음은 사건에 연관 흐름이 하나만 있을 때만 쓴다 (여러 갈래로 나뉜 사건은 묶지 않는다)
  const flow = e.relatedGroups?.length === 1 ? e.relatedGroups[0] : null;
  return {
    id: e.id,
    title: e.title,
    occurredAt: e.occurredAt,
    datePrecision: e.datePrecision,
    reportedAt: e.reportedAt,
    displayOrder: e.displayOrder,
    articleCount: e.articles.length,
    flowTitle: flow?.title ?? null,
    flowArticleCount: flow ? new Set(flow.articleIds).size : 0,
  };
}

/**
 * 같은 달 안에서 같은 연관 흐름에 속한 사건 여러 개를 한 묶음으로 합친다.
 * 묶음은 그 흐름의 첫 사건 자리에 놓이고, 흐름이 없거나 혼자인 사건은 그대로 둔다.
 */
export function groupFlows(items: TimelineEventItem[]): TimelineEntry[] {
  const count = new Map<string, number>();
  for (const e of items) if (e.flowTitle) count.set(e.flowTitle, (count.get(e.flowTitle) ?? 0) + 1);
  const out: TimelineEntry[] = [];
  const placed = new Map<string, Extract<TimelineEntry, { kind: "flow" }>>();
  for (const e of items) {
    if (!e.flowTitle || (count.get(e.flowTitle) ?? 0) < 2) {
      out.push({ kind: "event", event: e });
      continue;
    }
    const g = placed.get(e.flowTitle);
    if (g) {
      g.events.push(e);
      g.articleCount = Math.max(g.articleCount, e.flowArticleCount);
    } else {
      const entry = { kind: "flow" as const, title: e.flowTitle, events: [e], articleCount: e.flowArticleCount };
      placed.set(e.flowTitle, entry);
      out.push(entry);
    }
  }
  return out;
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
 * 결과 순서: ① 기사 제목에 키워드가 있는 기사 ② 연결된 사건명에 있는 기사 ③ 요약(사실·맥락·영향)에만 있는 기사.
 * 같은 묶음 안에서는 사건의 직접 근거 기사 먼저, 같으면 최신 순.
 */
export function searchArticles(
  query: string,
  articles: Article[],
  events: IssueEvent[],
  industryId: string | null,
  range: SearchRange = {},
): Article[] {
  return rankArticles(query, articles, events, industryId, range).map((r) => r.article);
}

type SearchRange = { from?: string | null; to?: string | null; months?: string[] | null };

/** 검색어가 걸린 곳: 0 기사 제목, 1 연결된 사건명, 2 요약(사실·맥락·영향)에만 언급 */
export type MatchTier = 0 | 1 | 2;

/** searchArticles 와 같은 결과·순서에, 기사마다 어디서 걸렸는지(tier)를 붙인다 */
export function rankArticles(
  query: string,
  articles: Article[],
  events: IssueEvent[],
  industryId: string | null,
  range: SearchRange = {},
): { article: Article; tier: MatchTier }[] {
  const q = normalizeQuery(query);
  // 키워드도 기간도 없으면 찾지 않는다. 기간만 고르면 그 기간의 기사를 보여준다
  if (!q && !range.from && !range.to && !range.months?.length) return [];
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
  const has = (text: string) => terms.every((t) => text.includes(t));
  // 0: 제목, 1: 제목+사건명, 2: 요약까지. 키워드가 없으면 모두 0
  const tier = new Map<string, MatchTier>();
  for (const a of articles) {
    const title = a.title.toLowerCase();
    const withEvents = [title, ...(eventTitlesByArticle.get(a.id) ?? [])].join(" ").toLowerCase();
    const all = [withEvents, a.fact, a.context, a.impact].filter(Boolean).join(" ").toLowerCase();
    const t = has(title) ? 0 : has(withEvents) ? 1 : has(all) ? 2 : -1;
    if (t !== -1) tier.set(a.id, t);
  }
  return articles
    .filter((a) => industryId === null || a.industryId === industryId)
    .filter((a) => !a.offTopic) // 반도체와 무관한 기사는 검색에서 뺀다
    .filter((a) => inRange(a.publishedAt.slice(0, 7), range.from, range.to))
    .filter((a) => !range.months?.length || range.months.includes(a.publishedAt.slice(0, 7)))
    .filter((a) => tier.has(a.id))
    .sort(
      (a, b) =>
        tier.get(a.id)! - tier.get(b.id)! ||
        Number(directIds.has(b.id)) - Number(directIds.has(a.id)) ||
        b.publishedAt.localeCompare(a.publishedAt),
    )
    .map((article) => ({ article, tier: tier.get(article.id)! }));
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
