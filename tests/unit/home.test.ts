import { test } from "node:test";
import assert from "node:assert/strict";
import {
  daysBefore,
  eventDate,
  eventUpdates,
  eventsByMonth,
  missedSince,
  monthWindow,
  pickMonth,
  selectableMonths,
  shortDate,
  updatesSince,
  visitHome,
} from "../../src/lib/home.ts";
import { events } from "../../src/data/mock/index.ts";
import type { IssueEvent } from "../../src/types/domain.ts";

const base = events[0];
function ev(id: string, occurredAt: string, extra: Partial<IssueEvent> = {}): IssueEvent {
  return { ...base, id, occurredAt, datePrecision: "day", status: "published", relatedGroups: [], ...extra };
}

test("날짜 표기: 일까지 있으면 MM.DD, 달까지만 있으면 n월", () => {
  assert.equal(shortDate("2026-12-18"), "12.18");
  assert.equal(shortDate("2026-05"), "5월");
  assert.equal(eventDate(ev("a", "2026-03-01", { datePrecision: "month" })), "2026-03");
  assert.equal(eventDate(ev("a", "2026-03-01", { datePrecision: "unknown", reportedAt: "2026-03-09" })), "2026-03-09");
});

test("달별 사건은 최신순, 철회된 사건은 뺀다", () => {
  const map = eventsByMonth([
    ev("a", "2026-12-04"),
    ev("b", "2026-12-18"),
    ev("c", "2026-12-12", { status: "withdrawn" }),
    ev("d", "2026-10-02"),
  ]);
  assert.deepEqual(map["2026-12"].map((e) => e.id), ["b", "a"]);
  assert.deepEqual(Object.keys(map).sort(), ["2026-10", "2026-12"]);
});

test("고를 수 있는 달은 이번 달까지", () => {
  const months = selectableMonths("2026-06-15", "2026-01", "2026-12");
  assert.equal(months[months.length - 1], "2026-06");
  assert.equal(months.length, 6);
});

test("처음 달: 주소의 달 → 사건 있는 최근 달 → 마지막 달", () => {
  const months = ["2026-01", "2026-02", "2026-03"];
  assert.equal(pickMonth(months, ["2026-01"], "2026-02"), "2026-02");
  assert.equal(pickMonth(months, ["2026-01", "2026-02"], "2030-01"), "2026-02");
  assert.equal(pickMonth(months, [], null), "2026-03");
});

test("월 선택 다섯 칸: 끝에서는 빈칸", () => {
  const months = ["2026-01", "2026-02", "2026-03"];
  assert.deepEqual(monthWindow(months, "2026-03"), ["2026-01", "2026-02", "2026-03", null, null]);
  assert.deepEqual(monthWindow(months, "2026-01"), [null, null, "2026-01", "2026-02", "2026-03"]);
});

test("같은 흐름에 앞선 사건이 있으면 상태 변화, 아니면 새 사건", () => {
  const flow = [{ title: "계약 검토 AI", description: "", articleIds: [] }];
  const list = eventUpdates([
    ev("start", "2026-09-04", { relatedGroups: flow, basisDate: "2026-09-04" }),
    ev("now", "2026-12-18", { relatedGroups: flow, basisDate: "2026-12-18" }),
    ev("other", "2026-12-15", { basisDate: "2026-12-15" }),
  ]);
  assert.deepEqual(
    list.map((u) => [u.id, u.kind]),
    [
      ["now", "status"],
      ["other", "new"],
      ["start", "new"],
    ],
  );
  assert.deepEqual(updatesSince(list, "2026-12-15").map((u) => u.id), ["now"]);
  // 오늘 뒤의 날짜는 넣지 않는다
  assert.deepEqual(updatesSince(list, "2026-09-01", "2026-12-16").map((u) => u.id), ["other", "start"]);
});

test("방문 기록: 첫 방문 → 다음 날 방문 → 같은 날 다시", () => {
  const first = visitHome(null, "2026-12-10");
  assert.equal(first.since, null);
  const second = visitHome(first.next, "2026-12-19");
  assert.equal(second.since, "2026-12-10");
  const again = visitHome(second.next, "2026-12-19");
  assert.equal(again.since, "2026-12-10");
  assert.equal(missedSince(again.next, "2026-12-19"), "2026-12-10");
  assert.equal(missedSince(first.next, "2026-12-10"), null);
});

test("며칠 전 날짜", () => {
  assert.equal(daysBefore("2026-12-22", 7), "2026-12-15");
  assert.equal(daysBefore("2026-01-03", 30), "2025-12-04");
});
