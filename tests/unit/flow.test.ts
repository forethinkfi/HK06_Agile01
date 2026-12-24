import { test } from "node:test";
import assert from "node:assert/strict";
import {
  groupByMonth,
  inRange,
  orderEventArticles,
  rankArticles,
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

test("검색: 요약에만 언급된 기사는 tier 2 로, 제목·사건명 기사 뒤에 온다", () => {
  const base = articles.find((a) => a.industryId === "semiconductor")!;
  const titled = { ...base, id: "t-title", title: "제미나이 새 모델", fact: null, context: null, impact: null };
  const mentioned = { ...base, id: "t-mention", title: "월마트 AI 동맹", fact: "제미나이 대화창에서 결제", publishedAt: "2026-12-31" };
  const r = rankArticles("제미나이", [mentioned, titled], [], "semiconductor");
  assert.deepEqual(
    r.map((x) => [x.article.id, x.tier]),
    [
      ["t-title", 0],
      ["t-mention", 2],
    ],
  );
  assert.deepEqual(
    searchArticles("제미나이", [mentioned, titled], [], "semiconductor").map((a) => a.id),
    r.map((x) => x.article.id),
  );
});

test("검색: 사건명으로도 찾는다", () => {
  const r = searchArticles("메모리플레이션", articles, events, "semiconductor");
  assert.ok(r.some((a) => a.id === "c1")); // 제목에는 없지만 사건명에 있음
});

test("서비스 기간은 2026년 1월 – 12월 (12개월)", async () => {
  const { periodMonths, PERIOD_START, PERIOD_END } = await import("../../src/lib/flow.ts");
  const months = periodMonths();
  assert.equal(months.length, 12);
  assert.equal(months[0], PERIOD_START);
  assert.equal(months.at(-1), PERIOD_END);
  assert.ok(months.every((m) => m.startsWith("2026-"))); // 2025년 달은 화면에 나오지 않는다
});

test("기간 정리: 범위 밖은 안으로, 시작이 끝보다 늦으면 바꾼다", async () => {
  const { normalizeRange } = await import("../../src/lib/flow.ts");
  assert.deepEqual(normalizeRange("2024-05", "2027-03"), { from: "2026-01", to: "2026-12" });
  assert.deepEqual(normalizeRange("2026-04", "2026-02"), { from: "2026-02", to: "2026-04" });
  assert.deepEqual(normalizeRange(null, null), { from: null, to: null });
});

test("흐름은 서비스 기간 밖 사건을 넣지 않는다", () => {
  const months = groupByMonth([fakeEvent("old", "2025-12", 1), fakeEvent("in", "2026-03", 1)]).map((m) => m.month);
  assert.deepEqual(months, ["2026-03"]);
});

test("검색: 키워드 + 기간을 함께, 기간만으로도 찾는다", () => {
  const both = searchArticles("삼성", articles, events, "semiconductor", { from: "2026-02", to: "2026-02" });
  assert.ok(both.length > 0 && both.every((a) => a.publishedAt.startsWith("2026-02")));
  const onlyPeriod = searchArticles("", articles, events, "semiconductor", { from: "2026-11", to: "2026-12" });
  assert.ok(onlyPeriod.length > 0 && onlyPeriod.every((a) => a.publishedAt >= "2026-11"));
  assert.deepEqual(searchArticles("", articles, events, "semiconductor"), []);
});

test("연도 + 여러 달 선택 (year·m)", async () => {
  const { parseMonthSelection } = await import("../../src/lib/flow.ts");
  assert.deepEqual(parseMonthSelection("2026", "03,1,03,13")?.list, ["2026-01", "2026-03"]);
  assert.equal(parseMonthSelection("2026", null)?.list.length, 12);
  assert.equal(parseMonthSelection("2024", "01"), null); // 서비스 기간 밖
  assert.equal(parseMonthSelection("abcd", "01"), null);
  assert.equal(parseMonthSelection(null, "01"), null);
});

test("떨어진 달만 골라도 그 달만 (흐름·검색)", () => {
  const months = groupByMonth(events, { months: ["2026-01", "2026-04"] }).map((m) => m.month);
  assert.deepEqual(months, ["2026-01", "2026-04"]);
  const found = searchArticles("", articles, events, "semiconductor", { months: ["2026-01", "2026-11"] });
  assert.ok(found.length > 0 && found.every((a) => a.publishedAt.startsWith("2026-01") || a.publishedAt.startsWith("2026-11")));
});

test("서비스 기간 밖 연도는 무시한다", async () => {
  const { parseMonthSelection, selectionText } = await import("../../src/lib/flow.ts");
  assert.deepEqual(parseMonthSelection("2026,2025", "03,01")?.list, ["2026-01", "2026-03"]);
  assert.deepEqual(parseMonthSelection("2024,2026", "05")?.list, ["2026-05"]);
  assert.equal(parseMonthSelection("2025,2026", null)?.list.length, 12);
  assert.equal(selectionText(["2026", "2025"], ["03", "01"]), "2025년, 2026년 · 1월, 3월");
  assert.equal(selectionText(["2026"], []), "2026년 전체");
});

test("같은 달·같은 흐름의 사건은 한 묶음으로, 혼자인 흐름과 흐름 없는 사건은 그대로", async () => {
  const { groupFlows, toTimelineItem } = await import("../../src/lib/flow.ts");
  const flow = (title: string, ids: string[]) => [{ title, description: "", articleIds: ids }];
  const items = [
    fakeEvent("w1", "2026-05", 1, { relatedGroups: flow("삼성 노사", ["a1", "a2"]) }),
    fakeEvent("x1", "2026-05", 2, { relatedGroups: [] }),
    fakeEvent("w2", "2026-05", 3, { relatedGroups: flow("삼성 노사", ["a1", "a2", "a3"]) }),
    fakeEvent("s1", "2026-05", 4, { relatedGroups: flow("혼자인 흐름", ["a4"]) }),
    fakeEvent("m1", "2026-05", 5, { relatedGroups: [...flow("갈래1", ["a5"]), ...flow("갈래2", ["a6"])] }),
  ].map(toTimelineItem);
  const out = groupFlows(items);
  assert.deepEqual(
    out.map((e) => (e.kind === "flow" ? `flow:${e.title}:${e.events.map((x) => x.id).join(",")}:${e.articleCount}` : e.event.id)),
    ["flow:삼성 노사:w1,w2:3", "x1", "s1", "m1"],
  );
});

test("키워드 검색: 제목에 있는 기사가 요약에만 있는 기사보다 먼저", async () => {
  const { searchArticles } = await import("../../src/lib/flow.ts");
  const mk = (id: string, title: string, date: string, fact: string | null = null) =>
    ({ ...articles[0], id, title, publishedAt: date, fact, context: null, impact: null, industryId: "semiconductor" });
  const list = [
    mk("s1", "웨이퍼 기업 인수", "2026-12-01", "배터리 소재로도 넓힌다"),
    mk("t1", "배터리 점유율 하락", "2026-01-01"),
    mk("x1", "관련 없는 기사", "2026-06-01"),
  ];
  const out = searchArticles("배터리", list, [], "semiconductor");
  assert.deepEqual(out.map((a) => a.id), ["t1", "s1"]);
});

test("키워드 검색: 반도체와 무관한 기사(offTopic)는 결과에서 뺀다", async () => {
  const { searchArticles } = await import("../../src/lib/flow.ts");
  const mk = (id: string, offTopic: boolean) =>
    ({ ...articles[0], id, title: "배터리 기사", publishedAt: "2026-03-01", offTopic, industryId: "semiconductor" });
  const out = searchArticles("배터리", [mk("on", false), mk("off", true)], [], "semiconductor");
  assert.deepEqual(out.map((a) => a.id), ["on"]);
});
