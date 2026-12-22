/**
 * 관심 산업 홈(와이어프레임 v2 03·04·08·13~16)과 놓친 소식(05·06) 계산. 순수 함수.
 * 프레임워크 import 가 없어야 node --test 로 바로 검사할 수 있다.
 */
import type { IssueEvent } from "../types/domain.ts";
import { eventMonth, periodMonths } from "./flow.ts";

/** 홈 목록 한 줄 */
export interface MonthEvent {
  id: string;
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
}

export const CHANGE_KIND_TEXT: Record<EventUpdate["kind"], string> = { new: "새 사건", status: "상태 변화" };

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

/** 게시된 사건을 달별로, 달 안에서는 최신순 (산업 홈은 개수 제한 없이 나열) */
export function eventsByMonth(events: IssueEvent[]): Record<string, MonthEvent[]> {
  const out: Record<string, MonthEvent[]> = {};
  for (const e of events) {
    if (e.status === "withdrawn") continue;
    const m = eventMonth(e);
    (out[m] ??= []).push({ id: e.id, title: e.title, date: eventDate(e), summary: e.description });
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

/** 월 선택 다섯 칸: 가운데가 고른 달, 양옆 두 칸씩. 범위 밖은 null */
export function monthWindow(months: string[], selected: string): (string | null)[] {
  const i = months.indexOf(selected);
  return [-2, -1, 0, 1, 2].map((d) => months[i + d] ?? null);
}

/**
 * 놓친 소식 후보. 같은 연관 흐름에 앞선 사건이 있으면 '상태 변화', 정정된 사건도 '상태 변화', 나머지는 '새 사건'.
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
      return {
        id: e.id,
        title: e.title,
        summary: e.monthSummary ?? e.description,
        changedAt: (e.basisDate || e.reportedAt).slice(0, 10),
        kind: hasEarlier || e.status === "corrected" ? "status" : "new",
        articleCount: e.articles.length,
      };
    })
    .sort((a, b) => b.changedAt.localeCompare(a.changedAt) || a.id.localeCompare(b.id));
}

/** since(YYYY-MM-DD) 이후, today 까지 바뀐 사건만 (since 그날은 이미 봤으니 뺀다. 오늘 뒤의 날짜는 아직 일어나지 않은 일) */
export function updatesSince(updates: EventUpdate[], since: string, today?: string): EventUpdate[] {
  return updates.filter((u) => u.changedAt > since && (!today || u.changedAt <= today));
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
