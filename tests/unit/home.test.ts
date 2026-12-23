import { test } from "node:test";
import assert from "node:assert/strict";
import {
  afterOnboardingHref,
  daysBefore,
  eventDate,
  eventUpdates,
  eventsByMonth,
  homeHref,
  missedSince,
  monthIndexAfterDrag,
  onboardingHref,
  pickMonth,
  selectableMonths,
  shortDate,
  updatesSince,
  visitHome,
} from "../../src/lib/home.ts";
import { events } from "../../src/data/mock/index.ts";
import type { Article, IssueEvent } from "../../src/types/domain.ts";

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

const art = (id: string, publishedAt: string): Article => ({
  id, industryId: "ai", title: `기사 ${id}`, publisher: "한국경제", publishedAt, url: null, label: null,
  fact: null, context: null, impact: null, aiSummary: true,
});
const link = (articleId: string) => ({ articleId, isDirect: true, relevanceNote: null });
/** 9월 발표 → 10월 두 번 → 12월 유료화처럼 여러 달에 걸친 사건 */
const shuttle = ev("shuttle", "2026-12-18", {
  basisDate: "2026-12-18",
  monthSummary: null,
  articles: ["s1", "s2", "s3", "s4"].map(link),
  timeline: [
    { kind: "start", period: "2026-09-04", text: "계획 발표", articleIds: ["s1"] },
    { kind: "change", period: "2026-10-02", text: "시범 시작", articleIds: ["s2"] },
    { kind: "change", period: "2026-10-16", text: "300회 달성", articleIds: ["s3"] },
    { kind: "now", period: "2026-12-18", text: "유료 운행", articleIds: ["s4"] },
  ],
});
const shuttleArticles = [art("s1", "2026-09-04"), art("s2", "2026-10-02"), art("s3", "2026-10-16"), art("s4", "2026-12-18")];

test("월별 주요 뉴스: 여러 달에 걸친 사건은 달마다 그달의 마지막 단계 한 줄, 기사로 연결", () => {
  const map = eventsByMonth([shuttle], shuttleArticles);
  assert.deepEqual(Object.keys(map).sort(), ["2026-09", "2026-10", "2026-12"]);
  assert.deepEqual(map["2026-10"], [
    { id: "shuttle", articleId: "s3", title: "기사 s3", date: "2026-10-16", summary: "300회 달성" },
  ]);
  // 연결된 기사를 못 찾으면 사건 자체를 그 사건의 달에 둔다
  assert.deepEqual(eventsByMonth([shuttle], [])["2026-12"].map((e) => [e.title, e.articleId]), [[shuttle.title, null]]);
});

test("놓친 소식: 기준일 전에 시작된 사건은 사건 변화, 뒤에 시작됐으면 새 사건", () => {
  const list = eventUpdates([shuttle]);
  assert.equal(list[0].summary, "유료 운행");
  assert.deepEqual(updatesSince(list, "2026-12-10").map((u) => u.kind), ["status"]);
  assert.deepEqual(updatesSince(list, "2026-09-04").map((u) => u.kind), ["status"]);
  assert.deepEqual(updatesSince(list, "2026-09-01").map((u) => u.kind), ["new"]);
  assert.deepEqual(updatesSince(list, "2026-12-18"), []);
  // 정정됐어도 기준일 뒤에 시작한 사건은 새 사건
  assert.deepEqual(updatesSince(eventUpdates([{ ...shuttle, status: "corrected" }]), "2026-09-01").map((u) => u.kind), ["new"]);
});

test("월별 주요 뉴스: 그달 마지막 단계에 기사가 없으면 앞 단계로 바꾸지 않고 사건으로 연결", () => {
  const timeline = shuttle.timeline.map((s) => (s.period === "2026-10-16" ? { ...s, articleIds: [] } : s));
  const [row] = eventsByMonth([{ ...shuttle, timeline }], shuttleArticles)["2026-10"];
  assert.deepEqual([row.articleId, row.title, row.date, row.summary], [null, shuttle.title, "2026-10-16", "300회 달성"]);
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

test("월 선택 밀기: 가까운 달에 맞추고 끝을 넘지 않는다", () => {
  const at = (dx: number, index = 5) => monthIndexAfterDrag(index, dx, 70, 12);
  assert.equal(at(10), 5); // 조금 움직이면 그대로
  assert.equal(at(30), 4); // 짧게 튕기면 한 달
  assert.equal(at(-30), 6);
  assert.equal(at(23), 5); // 튕기기 문턱 바로 앞뒤
  assert.equal(at(24), 4);
  assert.equal(at(-23), 5);
  assert.equal(at(-24), 6);
  assert.equal(at(150), 3); // 길게 밀면 여러 달
  assert.equal(at(-220), 8);
  assert.equal(at(400, 1), 0);
  assert.equal(at(-400, 10), 11);
  assert.equal(monthIndexAfterDrag(3, 0, 0, 12), 3); // 폭을 못 재도 안전
});

test("같은 흐름에 앞선 사건이 있으면 사건 변화, 아니면 새 사건", () => {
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

test("홈 주소: 없는 값은 넣지 않는다", () => {
  assert.equal(homeHref({}), "/timeline");
  assert.equal(homeHref({ industry: "ai", month: null, more: false }), "/timeline?industry=ai");
  assert.equal(homeHref({ month: "2026-10", more: true }), "/timeline?month=2026-10&more=1");
});

test("온보딩을 거쳐도 보려던 산업·달·펼침을 이어서 연다", () => {
  const href = onboardingHref("/timeline?industry=ai&month=2026-10&more=1");
  assert.equal(href, "/onboarding?industry=ai&month=2026-10&more=1");
  const query = href.slice("/onboarding".length);
  assert.equal(afterOnboardingHref(query, ["auto", "ai"], "auto"), "/timeline?industry=ai&month=2026-10&more=1");
  // 보려던 산업을 고르지 않았으면 고른 산업의 첫 화면
  assert.equal(afterOnboardingHref(query, ["auto"], "auto"), "/timeline?industry=auto");
});

test("온보딩: 산업 홈이 아닌 주소는 넘기지 않고, 주소에 값이 없으면 고른 산업으로 연다", () => {
  assert.equal(onboardingHref("/timeline"), "/onboarding");
  assert.equal(onboardingHref("/events/hk-T27?tab=month"), "/onboarding");
  assert.equal(afterOnboardingHref("", ["ai"], "ai"), "/timeline?industry=ai");
  assert.equal(afterOnboardingHref("", [], null), "/timeline");
  assert.equal(afterOnboardingHref("?month=2026-10", ["auto"], "auto"), "/timeline?industry=auto&month=2026-10");
});
