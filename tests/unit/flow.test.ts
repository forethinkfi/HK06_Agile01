import { test } from "node:test";
import assert from "node:assert/strict";
import {
  groupByMonth,
  inRange,
  orderEventArticles,
  searchArticles,
  sourceNumbers,
  eventMonth,
} from "../../src/lib/flow.ts";
import { articles, events } from "../../src/data/mock/index.ts";
import type { IssueEvent } from "../../src/types/domain.ts";

const base = events[0];
function fakeEvent(id: string, month: string, displayOrder: number, extra: Partial<IssueEvent> = {}): IssueEvent {
  return { ...base, id, occurredAt: `${month}-10`, displayOrder, ...extra };
}

test("사건이 없는 달은 만들지 않는다", () => {
  const months = groupByMonth(events).map((m) => m.month);
  assert.deepEqual(months, ["2026-01", "2026-02", "2026-03", "2026-04", "2026-07", "2026-11"]);
});

test("한 달 3개 초과면 나머지는 더 보기로 넘긴다", () => {
  const list = [1, 2, 3, 4, 5].map((n) => fakeEvent(`x${n}`, "2026-05", 6 - n));
  const [may] = groupByMonth(list);
  assert.equal(may.events.length, 3);
  assert.equal(may.moreEvents.length, 2);
  assert.equal(may.hasMore, true);
  // displayOrder 순: x5(1), x4(2), x3(3) 가 앞
  assert.deepEqual(may.events.map((e) => e.id), ["x5", "x4", "x3"]);
});

test("3개 이하면 더 보기가 없다", () => {
  const [m] = groupByMonth([fakeEvent("y1", "2026-06", 1), fakeEvent("y2", "2026-06", 2)]);
  assert.equal(m.hasMore, false);
  assert.equal(m.moreEvents.length, 0);
});

test("내려간 사건은 흐름에서 빠진다", () => {
  const months = groupByMonth([fakeEvent("z1", "2026-08", 1, { status: "withdrawn" })]);
  assert.equal(months.length, 0);
});

test("기간 선택: 1월–4월만", () => {
  const months = groupByMonth(events, { from: "2026-01", to: "2026-04" }).map((m) => m.month);
  assert.deepEqual(months, ["2026-01", "2026-02", "2026-03", "2026-04"]);
  assert.equal(inRange("2026-05", "2026-01", "2026-04"), false);
});

test("발생일 미확인이면 보도일의 달로 묶는다", () => {
  assert.equal(
    eventMonth({ occurredAt: "2026-01-01", datePrecision: "unknown", reportedAt: "2026-02-03" }),
    "2026-02",
  );
});

test("근거 번호는 사건 기사 목록 순서", () => {
  const jan = events.find((e) => e.id === "e2601")!;
  assert.deepEqual(sourceNumbers(jan, ["a3", "a4"]), [3, 4]);
  assert.deepEqual(sourceNumbers(jan, ["없는기사"]), []);
});

test("모든 요약 문장의 근거 기사는 그 사건의 기사다", () => {
  for (const e of events) {
    const ids = new Set(e.articles.map((l) => l.articleId));
    for (const c of e.claims) for (const id of c.sourceArticleIds) assert.ok(ids.has(id), `${e.id} ${id}`);
    for (const s of e.timeline) for (const id of s.articleIds) assert.ok(articles.some((a) => a.id === id), id);
  }
});

test("직접 근거 먼저, 같으면 최신 먼저", () => {
  const jan = events.find((e) => e.id === "e2601")!;
  const items = jan.articles.map((link, i) => ({
    link,
    article: articles.find((a) => a.id === link.articleId)!,
    number: i + 1,
  }));
  const ordered = orderEventArticles(items).map((i) => i.article.id);
  assert.deepEqual(ordered.slice(0, 2), ["a3", "a5"]); // 직접 근거(01.15, 01.14)
  assert.equal(ordered[2], "a7"); // 그다음 가장 최신(02.23)
});

test("검색: 기본은 선택한 산업 안에서만", () => {
  const semi = searchArticles("삼성", articles, events, "semiconductor");
  assert.ok(semi.length > 0);
  assert.ok(semi.every((a) => a.industryId === "semiconductor"));
});

test("검색: 전체 산업을 켜면 다른 산업도 찾는다", () => {
  const all = searchArticles("삼성", articles, events, null);
  assert.ok(all.some((a) => a.industryId !== "semiconductor"));
});

test("검색: 없는 키워드는 무관한 기사로 채우지 않는다", () => {
  assert.deepEqual(searchArticles("없는키워드xyz", articles, events, "semiconductor"), []);
  assert.deepEqual(searchArticles("   ", articles, events, "semiconductor"), []);
});

test("검색: 사건명으로도 찾는다", () => {
  const r = searchArticles("메모리플레이션", articles, events, "semiconductor");
  assert.ok(r.some((a) => a.id === "c1")); // 제목에는 없지만 사건명에 있음
});

test("서비스 기간은 2025년 1월 – 2026년 12월 (24개월)", async () => {
  const { periodMonths, PERIOD_START, PERIOD_END } = await import("../../src/lib/flow.ts");
  const months = periodMonths();
  assert.equal(months.length, 24);
  assert.equal(months[0], PERIOD_START);
  assert.equal(months.at(-1), PERIOD_END);
  assert.equal(months[12], "2026-01");
});

test("기간 정리: 범위 밖은 안으로, 시작이 끝보다 늦으면 바꾼다", async () => {
  const { normalizeRange } = await import("../../src/lib/flow.ts");
  assert.deepEqual(normalizeRange("2024-05", "2027-03"), { from: "2025-01", to: "2026-12" });
  assert.deepEqual(normalizeRange("2026-04", "2025-02"), { from: "2025-02", to: "2026-04" });
  assert.deepEqual(normalizeRange(null, null), { from: null, to: null });
});

test("흐름은 서비스 기간 밖 사건을 넣지 않는다", () => {
  const months = groupByMonth([fakeEvent("old", "2024-12", 1), fakeEvent("in", "2025-03", 1)]).map((m) => m.month);
  assert.deepEqual(months, ["2025-03"]);
});

test("검색: 키워드 + 기간을 함께, 기간만으로도 찾는다", () => {
  const both = searchArticles("삼성", articles, events, "semiconductor", { from: "2026-02", to: "2026-02" });
  assert.ok(both.length > 0 && both.every((a) => a.publishedAt.startsWith("2026-02")));
  const onlyPeriod = searchArticles("", articles, events, "semiconductor", { from: "2026-11", to: "2026-12" });
  assert.ok(onlyPeriod.length > 0 && onlyPeriod.every((a) => a.publishedAt >= "2026-11"));
  assert.deepEqual(searchArticles("", articles, events, "semiconductor"), []);
});
