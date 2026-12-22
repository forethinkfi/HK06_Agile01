/**
 * 키워드별 흐름 (와이어프레임 v2 07·07-B~F) 계산. 순수 함수.
 * 프레임워크 import 가 없어야 node --test 로 바로 검사할 수 있다.
 */
import type { Article, IssueEvent } from "../types/domain.ts";
import { eventMonth, normalizeQuery, periodMonths } from "./flow.ts";
import { eventDate } from "./home.ts";

/**
 * 키워드 검색 주소 (/search). 서버·화면 양쪽에서 쓴다.
 * industry = 들어온 관심 산업(돌아갈 홈), scope = 검색 범위(없으면 전체 산업, 있으면 그 산업만)
 */
export function searchHref(industryId: string, q?: string, month?: string, scope?: string | null) {
  const p = new URLSearchParams({
    ...(q ? { q } : {}),
    industry: industryId,
    ...(scope ? { scope } : {}),
    ...(month ? { month } : {}),
  });
  return `/search?${p.toString()}`;
}

/** 한 달에 처음 보여줄 주요 사건 수. 나머지는 '나머지 n건 더보기' (07-C·E) */
export const KEYWORD_EVENTS_FIRST = 3;

/** 키워드가 사건명·설명·월 요약·흐름 제목·타임라인 문장에 모두 들어 있는 게시된 사건 */
export function matchEvents(query: string, events: IssueEvent[], industryId: string | null): IssueEvent[] {
  const q = normalizeQuery(query);
  if (!q) return [];
  const terms = q.split(" ");
  return events.filter((e) => {
    if (e.status === "withdrawn") return false;
    if (industryId !== null && e.industryId !== industryId) return false;
    const text = [
      e.title,
      e.description,
      e.monthSummary ?? "",
      ...e.relatedGroups.map((g) => g.title),
      ...e.timeline.map((s) => s.text),
    ]
      .join(" ")
      .toLowerCase();
    return terms.every((t) => text.includes(t));
  });
}

/** 결과가 있는 첫 달부터 마지막 달까지 빈 달 없이 (사건 없는 달은 07-D 로 보여준다) */
export function keywordMonths(months: string[]): string[] {
  const sorted = [...new Set(months)].sort();
  if (!sorted.length) return [];
  return periodMonths(sorted[0], sorted[sorted.length - 1]);
}

/** 처음 고를 달: 주소의 달 → 사건이 있는 가장 최근 달 → 마지막 달 */
export function keywordInitialMonth(months: string[], eventMonths: string[], requested?: string | null): string | null {
  if (!months.length) return null;
  if (requested && months.includes(requested)) return requested;
  const latest = [...eventMonths].filter((m) => months.includes(m)).sort().pop();
  return latest ?? months[months.length - 1];
}

/** 기사를 발행 달별로 (달 안에서 최신순) */
export function articlesByMonth(articles: Article[]): Record<string, Article[]> {
  const out: Record<string, Article[]> = {};
  for (const a of articles) (out[a.publishedAt.slice(0, 7)] ??= []).push(a);
  for (const list of Object.values(out)) list.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.id.localeCompare(b.id));
  return out;
}

export interface KeywordEvidence {
  date: string;
  title: string;
  articleId: string;
}

/**
 * 키워드 전체 흐름 요약 (07-B): 맞는 사건을 시간순으로 이어 쓴다.
 * 문장은 사건마다 미리 정리된 요약(월 요약, 없으면 설명)이고, 근거는 사건마다 대표 기사 1건(직접 근거 우선).
 */
export function keywordSummary(
  events: IssueEvent[],
  articles: Article[],
  max = 5,
): { lines: { month: string; text: string }[]; evidence: KeywordEvidence[] } {
  const asc = [...events].sort((a, b) => eventDate(a).localeCompare(eventDate(b)) || a.id.localeCompare(b.id)).slice(-max);
  const byId = new Map(articles.map((a) => [a.id, a]));
  const evidence: KeywordEvidence[] = [];
  for (const e of asc) {
    const link = e.articles.find((l) => l.isDirect && byId.has(l.articleId)) ?? e.articles.find((l) => byId.has(l.articleId));
    if (link) evidence.push({ date: eventDate(e), title: e.title, articleId: link.articleId });
  }
  return {
    lines: asc.map((e) => ({ month: eventMonth(e), text: e.monthSummary ?? e.description })),
    evidence,
  };
}
