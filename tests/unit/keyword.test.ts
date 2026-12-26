import { test } from "node:test";
import assert from "node:assert/strict";
import { articlesByMonth, keywordInitialMonth, keywordMonths, keywordSummary, matchEvents } from "../../src/lib/keyword.ts";
import { articles, events } from "../../src/data/mock/index.ts";
import type { IssueEvent } from "../../src/types/domain.ts";

const base = events[0];
function ev(id: string, occurredAt: string, extra: Partial<IssueEvent> = {}): IssueEvent {
  return { ...base, id, occurredAt, datePrecision: "day", status: "published", relatedGroups: [], timeline: [], ...extra };
}

test("키워드는 모든 낱말이 들어 있어야 맞는다, 철회·다른 산업은 뺀다", () => {
  const list = [
    ev("a", "2026-12-18", { title: "계약 검토 AI 정식 도입", description: "" }),
    ev("b", "2026-10-16", { title: "계약서 300건 검토", description: "AI 로 시범" }),
    ev("c", "2026-10-01", { title: "계약 검토 AI", description: "", status: "withdrawn" }),
    ev("d", "2026-10-01", { title: "계약 검토 AI", description: "", industryId: "auto" }),
    ev("e", "2026-09-01", { title: "다른 소식", description: "" }),
  ];
  assert.deepEqual(matchEvents("  계약  AI ", list, "semiconductor").map((e) => e.id), ["a", "b"]);
  assert.deepEqual(matchEvents("", list, null), []);
});

test("결과 달은 처음부터 끝까지 빈 달 없이", () => {
  assert.deepEqual(keywordMonths(["2026-12", "2026-09", "2026-12"]), ["2026-09", "2026-10", "2026-11", "2026-12"]);
  assert.deepEqual(keywordMonths([]), []);
});

test("처음 달: 주소 → 사건 있는 최근 달 → 마지막 달", () => {
  const m = ["2026-09", "2026-10", "2026-11"];
  assert.equal(keywordInitialMonth(m, ["2026-10"], "2026-11"), "2026-11");
  assert.equal(keywordInitialMonth(m, ["2026-09", "2026-10"], "2030-01"), "2026-10");
  assert.equal(keywordInitialMonth(m, [], null), "2026-11");
  assert.equal(keywordInitialMonth([], [], null), null);
});

test("기사는 발행 달별 최신순", () => {
  const map = articlesByMonth(articles.slice(0, 5));
  for (const list of Object.values(map)) {
    for (let i = 1; i < list.length; i++) assert.ok(list[i - 1].publishedAt >= list[i].publishedAt);
  }
});

test("요약은 시간순, 근거는 사건마다 기사 1건", () => {
  const s = keywordSummary([events[1], events[0]], articles);
  assert.equal(s.lines.length, 2);
  assert.ok(s.lines[0].month <= s.lines[1].month);
  assert.ok(s.evidence.length <= 2);
  // 문장마다 붙는 출처가 그대로 근거 목록이 된다
  assert.deepEqual(s.lines.flatMap((l) => l.source ?? []), s.evidence);
  // 근거 날짜는 연결한 기사의 발행일이다
  for (const e of s.evidence) assert.equal(e.date, articles.find((a) => a.id === e.articleId)?.publishedAt);
});
