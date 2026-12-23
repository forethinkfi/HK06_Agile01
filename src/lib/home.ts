/**
 * 관심 산업 홈(와이어프레임 v2 03·04·08·13~16)과 놓친 소식(05·06) 계산. 순수 함수.
 * 프레임워크 import 가 없어야 node --test 로 바로 검사할 수 있다.
 */
import type { Article, IssueEvent } from "../types/domain.ts";
import { eventMonth, periodMonths } from "./flow.ts";

/** 홈 목록 한 줄: 그달에 나온 사건 소식 하나 */
export interface MonthEvent {
  /** 사건 id */
  id: string;
  /** 누르면 여는 기사 (18 기사 상세). 연결된 기사가 없으면 null → 사건 상세로 */
  articleId: string | null;
  title: string;
  /** 표시·정렬용 날짜: YYYY-MM-DD, 발생일이 달까지만 있으면 YYYY-MM */
  date: string;
  /** 한 줄 설명 (홈 목록 제목 아래) */
  summary: string;
}

/** 놓친 소식 카드 한 장 */
export interface EventUpdate {
  id: string;
  title: string;
  summary: string;
  /** 바뀐 날 YYYY-MM-DD: 사건 정리 기준일, 없으면 보도일 */
  changedAt: string;
  kind: "new" | "status";
  articleCount: number;
  /** 사건이 시작된 날 YYYY-MM-DD. 단계 날짜가 달까지만 있으면 null */
  startedAt: string | null;
}

export const CHANGE_KIND_TEXT: Record<EventUpdate["kind"], string> = { new: "새 사건", status: "사건 변화" };

/** 사건 날짜: 발생일을 모르면 보도일, 달까지만 알면 YYYY-MM */
export function eventDate(e: Pick<IssueEvent, "occurredAt" | "datePrecision" | "reportedAt">): string {
  if (e.datePrecision === "unknown") return e.reportedAt.slice(0, 10);
  if (e.datePrecision === "month") return e.occurredAt.slice(0, 7);
  return e.occurredAt.slice(0, 10);
}

/** 2026-12-18 → 12.18, 2026-12 → 12월 */
export function shortDate(date: string): string {
  if (date.length <= 7) return `${Number(date.slice(5, 7))}월`;
  return `${date.slice(5, 7)}.${date.slice(8, 10)}`;
}

/** 단계 날짜가 일까지 있는지 (YYYY-MM-DD) */
const isDay = (period: string) => period.length > 7;

/** 사건의 대표 기사: 직접 근거 중 사건이 속한 달의 가장 최근 기사, 그달에 없으면 가장 최근 기사 */
export function leadArticle(e: IssueEvent, byId: Map<string, Article>): Article | null {
  const pick = (links: IssueEvent["articles"]) => {
    const list = links
      .flatMap((l) => byId.get(l.articleId) ?? [])
      .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.id.localeCompare(b.id));
    return list.find((a) => a.publishedAt.slice(0, 7) === eventMonth(e)) ?? list[0] ?? null;
  };
  return pick(e.articles.filter((l) => l.isDirect)) ?? pick(e.articles);
}

/**
 * 월별 주요 뉴스: 달 안에서는 최신순, 개수 제한 없음 (와이어프레임 03·13~16).
 * 한 사건이 여러 달에 걸치면 달마다 그달의 마지막 단계를 한 줄씩 보여준다 (9월 발표 → 10월 시범 → 12월 유료화).
 * 단계 날짜가 달까지만 있는 사건은 사건이 속한 달에 한 줄만 둔다.
 */
export function eventsByMonth(events: IssueEvent[], articles: Article[] = []): Record<string, MonthEvent[]> {
  const byId = new Map(articles.map((a) => [a.id, a]));
  const out: Record<string, MonthEvent[]> = {};
  for (const e of events) {
    if (e.status === "withdrawn") continue;
    const months = new Set<string>();
    const steps = e.timeline.filter((s) => isDay(s.period)).sort((a, b) => a.period.localeCompare(b.period)).reverse();
    for (const s of steps) {
      const m = s.period.slice(0, 7);
      if (months.has(m)) continue;
      months.add(m);
      // 단계에 연결된 기사가 없으면 사건 제목으로 두고 사건 상세로 연결한다
      const article = s.articleIds.flatMap((id) => byId.get(id) ?? [])[0];
      (out[m] ??= []).push({
        id: e.id,
        articleId: article?.id ?? null,
        title: article?.title ?? e.title,
        date: s.period,
        summary: s.text,
      });
    }
    const own = eventMonth(e);
    if (!months.has(own)) {
      (out[own] ??= []).push({
        id: e.id,
        articleId: leadArticle(e, byId)?.id ?? null,
        title: e.title,
        date: eventDate(e),
        summary: e.description,
      });
    }
  }
  for (const list of Object.values(out)) {
    list.sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
  }
  return out;
}

/** 월 선택에 쓰는 달: 서비스 시작부터 이번 달(서비스 끝을 넘지 않게)까지 */
export function selectableMonths(today: string, start?: string, end?: string): string[] {
  const all = periodMonths(start, end);
  const now = today.slice(0, 7);
  const upto = all.filter((m) => m <= now);
  return upto.length ? upto : all;
}

/** 처음 보여줄 달: 주소의 달이 고를 수 있는 달이면 그 달, 아니면 사건이 있는 가장 최근 달, 그것도 없으면 마지막 달 */
export function pickMonth(months: string[], withEvents: string[], requested?: string | null): string {
  if (requested && months.includes(requested)) return requested;
  const latest = [...withEvents].filter((m) => months.includes(m)).sort().pop();
  return latest ?? months[months.length - 1];
}

/** 짧게 튕겨도 한 달은 넘어가는 거리(px) */
const FLICK = 24;

/**
 * 월 선택 띠를 dx(px)만큼 민 뒤 가운데에 올 달의 순서. 오른쪽으로 밀면(+) 이전 달.
 * 가장 가까운 칸에 맞추고, 반 칸이 안 돼도 FLICK 이상이면 한 칸 넘긴다. 첫 달·마지막 달을 넘지 않는다.
 */
export function monthIndexAfterDrag(index: number, dx: number, cell: number, count: number): number {
  let moved = cell > 0 ? Math.round(Math.abs(dx) / cell) : 0;
  if (moved === 0 && Math.abs(dx) >= FLICK) moved = 1;
  return Math.max(0, Math.min(count - 1, dx > 0 ? index - moved : index + moved));
}

/**
 * 놓친 소식 후보. 같은 연관 흐름에 앞선 사건이 있거나 정정된 사건은 '사건 변화', 나머지는 '새 사건'.
 * 기준일 전에 이미 시작된 사건인지는 updatesSince 에서 본다.
 * 바뀐 날 최신순.
 */
export function eventUpdates(events: IssueEvent[]): EventUpdate[] {
  const live = events.filter((e) => e.status !== "withdrawn");
  const flowOf = (e: IssueEvent) => (e.relatedGroups?.length === 1 ? e.relatedGroups[0].title : null);
  return live
    .map((e): EventUpdate => {
      const flow = flowOf(e);
      const hasEarlier =
        flow !== null && live.some((o) => o.id !== e.id && flowOf(o) === flow && eventDate(o) < eventDate(e));
      const days = e.timeline.filter((s) => isDay(s.period)).sort((a, b) => a.period.localeCompare(b.period));
      return {
        id: e.id,
        title: e.title,
        summary: e.monthSummary ?? days[days.length - 1]?.text ?? e.description,
        changedAt: (e.basisDate || e.reportedAt).slice(0, 10),
        kind: hasEarlier || e.status === "corrected" ? "status" : "new",
        articleCount: e.articles.length,
        startedAt: days[0]?.period ?? null,
      };
    })
    .sort((a, b) => b.changedAt.localeCompare(a.changedAt) || a.id.localeCompare(b.id));
}

/** since(YYYY-MM-DD) 이후, today 까지 바뀐 사건만 (since 그날은 이미 봤으니 뺀다. 오늘 뒤의 날짜는 아직 일어나지 않은 일).
 * since 까지 이미 시작된 사건이면 '사건 변화', 그 뒤에 시작했으면 '새 사건' (와이어프레임 05) */
export function updatesSince(updates: EventUpdate[], since: string, today?: string): EventUpdate[] {
  return updates
    .filter((u) => u.changedAt > since && (!today || u.changedAt <= today))
    .map((u) => (u.startedAt ? { ...u, kind: u.startedAt <= since ? ("status" as const) : ("new" as const) } : u));
}

/** 오늘에서 days 일 전 YYYY-MM-DD */
export function daysBefore(today: string, days: number): string {
  const d = new Date(`${today.slice(0, 10)}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

/** 산업별 방문 기록: last = 마지막으로 홈을 연 날, prev = 그 전 방문일 */
export interface VisitRecord {
  last: string;
  prev: string | null;
}

/**
 * 홈을 열 때 방문 기록을 넘긴다.
 * - 처음이면 since 없음(08 첫 방문 홈) + 오늘로 기록
 * - 오늘 처음 열면 since = 지난 방문일, prev 로 밀어 둔다
 * - 오늘 이미 열었으면 기록은 그대로, since = 그 전 방문일 (같은 날 다시 와도 같은 놓친 소식)
 */
export function visitHome(record: VisitRecord | null, today: string): { since: string | null; next: VisitRecord } {
  if (!record) return { since: null, next: { last: today, prev: null } };
  if (record.last < today) return { since: record.last, next: { last: today, prev: record.last } };
  return { since: record.prev, next: record };
}

/** 놓친 소식 화면은 기록을 바꾸지 않고 홈과 같은 기준일을 읽는다 */
export function missedSince(record: VisitRecord | null, today: string): string | null {
  if (!record) return null;
  return record.last < today ? record.last : record.prev;
}

/** 관심 산업 홈 주소. 없는 값은 주소에 넣지 않는다 (산업이 없으면 기기에 저장된 관심 산업으로 열린다) */
export function homeHref({ industry, month, more }: { industry?: string | null; month?: string | null; more?: boolean }): string {
  const q = new URLSearchParams();
  if (industry) q.set("industry", industry);
  if (month) q.set("month", month);
  if (more) q.set("more", "1");
  return q.size ? `/timeline?${q}` : "/timeline";
}

/** 관심 산업이 없는 사람이 로그인하면 갈 온보딩 주소. 산업 홈으로 가려던 경우 산업·달·펼침을 함께 넘긴다 */
export function onboardingHref(next: string): string {
  const query = next.startsWith("/timeline?") ? next.slice("/timeline".length) : "";
  return `/onboarding${query}`;
}

/**
 * 온보딩을 저장한 뒤 갈 관심 산업 홈. query: 온보딩 주소의 값(로그인 전에 보려던 산업·달·펼침).
 * 보려던 산업을 고르지 않았으면 달은 버리고 고른 산업(current)의 첫 화면으로 간다.
 */
export function afterOnboardingHref(query: string, picked: string[], current: string | null): string {
  const q = new URLSearchParams(query);
  const wanted = q.get("industry");
  if (wanted && !picked.includes(wanted)) return homeHref({ industry: current });
  return homeHref({ industry: wanted ?? current, month: q.get("month"), more: q.get("more") === "1" });
}
