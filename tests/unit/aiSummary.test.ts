import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSummaryPrompt, parseSummary, type SummaryArticle } from "../../src/lib/aiSummary.ts";

const articles: SummaryArticle[] = [
  { number: 1, id: "a1", title: "조사 시작", publisher: "A", publishedAt: "2025-04-15", fact: "조사했다", context: null, impact: null },
  { number: 2, id: "a2", title: "관세 부과", publisher: "B", publishedAt: "2026-01-15", fact: "25% 관세", context: "재수출", impact: "영향 제한" },
];
const ok = (over: object = {}) =>
  JSON.stringify({
    claims: [
      { section: "change", label: "fact", text: "관세가 붙었어요.", sources: [2] },
      { section: "background", label: "analysis", text: "조사에서 시작됐어요.", sources: [1] },
      { section: "outlook", label: "analysis", text: "범위가 넓어질 수 있어요.", sources: [2, 2] },
    ],
    ...over,
  });

test("질문에는 사건과 근거 기사 번호만 들어간다", () => {
  const p = buildSummaryPrompt("미국 관세", articles);
  assert.match(p, /사건: 미국 관세/);
  assert.match(p, /\[1\] 조사 시작/);
  assert.match(p, /\[2\] 관세 부과/);
});

test("정상 응답: 세 구분, 근거 번호를 기사 id 로, 전망은 forecast 로 고정", () => {
  const claims = parseSummary(ok(), articles)!;
  assert.deepEqual(claims.map((c) => c.section), ["change", "background", "outlook"]);
  assert.deepEqual(claims[0].sourceArticleIds, ["a2"]);
  assert.deepEqual(claims[2].sourceArticleIds, ["a2"]); // 중복 제거
  assert.equal(claims[2].label, "forecast");
  assert.ok(claims.every((c) => c.aiSummary));
});

test("사건에 없는 근거 번호, 빈 근거, 깨진 JSON, 구분 누락은 버린다", () => {
  assert.equal(parseSummary(ok({ claims: [{ section: "change", label: "fact", text: "x", sources: [9] }] }), articles), null);
  const noSource = JSON.parse(ok());
  noSource.claims[0].sources = [];
  assert.equal(parseSummary(JSON.stringify(noSource), articles), null);
  const badSource = JSON.parse(ok());
  badSource.claims[1].sources = [3];
  assert.equal(parseSummary(JSON.stringify(badSource), articles), null);
  assert.equal(parseSummary("{not json", articles), null);
  const missing = JSON.parse(ok());
  missing.claims[2].section = "change";
  assert.equal(parseSummary(JSON.stringify(missing), articles), null);
  const badLabel = JSON.parse(ok());
  badLabel.claims[0].label = "opinion";
  assert.equal(parseSummary(JSON.stringify(badLabel), articles), null);
  const long = JSON.parse(ok());
  long.claims[0].text = "가".repeat(500);
  assert.equal(parseSummary(JSON.stringify(long), articles), null);
});

test("모델 고르기: 정식 → 버전 높은 순 → 짧은 이름", async () => {
  const { pickBestModel } = await import("../../src/lib/aiSummary.ts");
  assert.equal(pickBestModel([]), null);
  assert.equal(
    pickBestModel(["gemini-2.5-flash", "gemini-3.0-flash-preview", "gemini-3.0-flash", "gemini-3.0-flash-lite", "gemini-3.0-flash-001"]),
    "gemini-3.0-flash",
  );
  assert.equal(pickBestModel(["gemini-3.1-flash-preview"]), "gemini-3.1-flash-preview");
});
