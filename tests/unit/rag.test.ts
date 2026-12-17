import { test } from "node:test";
import assert from "node:assert/strict";
import { paragraphs, selectExcerpts, terms, type SourceDoc } from "../../src/lib/rag.ts";
import { buildSummaryPrompt } from "../../src/lib/aiSummary.ts";

const filler = "관련 업계는 이번 결정이 공급망에 미칠 영향을 주시하고 있다.";
const docs: SourceDoc[] = [
  { id: "hk-1", title: "삼성전자 HBM4 양산 출하", publishedAt: "2026-02-12",
    body: `삼성전자가 엔비디아에 HBM4 양산 출하를 시작했다고 12일 밝혔다. ${filler}\n\n회사 측은 HBM4 성능이 이전 세대보다 22% 빠르다고 설명했다. ${filler}` },
  { id: "hk-2", title: "날씨 소식", publishedAt: "2026-02-13",
    body: `내일은 전국이 맑고 기온이 오를 것으로 보인다. 주말에는 비 소식이 있다. ${filler}` },
  { id: "hk-3", title: "SK하이닉스 HBM4 공급 준비", publishedAt: "2026-02-20",
    body: `SK하이닉스도 HBM4 양산 공급을 준비하고 있다고 밝혔다. 업계는 경쟁이 치열해질 것으로 본다.` },
  { id: "hk-old", title: "삼성 HBM4 개발", publishedAt: "2025-03-01",
    body: `삼성전자는 HBM4 개발을 진행 중이라고 밝혔다. 양산 시점은 아직 정해지지 않았다고 설명했다.` },
];

test("낱말 조각: 한글 2글자 묶음과 영문·숫자", () => {
  assert.deepEqual(terms("HBM4 양산"), ["hbm4", "양산"]);
  assert.ok(terms("삼성전자").includes("전자"));
});

test("문단 자르기: 짧은 줄은 버리고 긴 문단은 나눈다", () => {
  assert.equal(paragraphs("짧음\n\n" + "가".repeat(50)).length, 1);
  const long = Array.from({ length: 30 }, (_, i) => `문장 ${i}번은 충분히 길게 쓴 문장이다.`).join(" ");
  assert.ok(paragraphs(long).every((p) => p.length <= 600));
});

test("사건과 관련된 문단만, 근거 기사 먼저 고른다", () => {
  const picked = selectExcerpts(docs, {
    query: "삼성전자, HBM4 세계 첫 양산 출하",
    linkedIds: ["hk-1"],
    eventDate: "2026-02-12",
  });
  assert.ok(picked.length > 0);
  assert.equal(picked[0].docId, "hk-1");
  assert.ok(picked[0].linked);
  assert.ok(!picked.some((p) => p.docId === "hk-2"), "무관한 기사(날씨)는 고르지 않는다");
  assert.ok(!picked.some((p) => p.docId === "hk-old"), "사건과 먼 시기의 연결 안 된 기사는 고르지 않는다");
  assert.ok(picked.some((p) => p.docId === "hk-3"), "같은 시기의 관련 기사는 참고로 고른다");
});

test("글자 수 상한을 지킨다", () => {
  const picked = selectExcerpts(docs, { query: "HBM4 양산", linkedIds: ["hk-1"], maxChars: 80, eventDate: "2026-02-12" });
  assert.ok(picked.reduce((n, p) => n + p.text.length, 0) <= 80);
});

test("질문에 발췌가 들어가고, 근거 번호가 없는 문단은 [참고]로 표시", () => {
  const p = buildSummaryPrompt("사건", [{ number: 1, id: "a", title: "t", publisher: "p", publishedAt: "2026-01-01", fact: null, context: null, impact: null }], [
    { number: 1, title: "t", text: "본문 문단" },
    { number: null, title: "다른 기사", text: "참고 문단" },
  ]);
  assert.match(p, /참고 본문 발췌/);
  assert.match(p, /\[1\] t: 본문 문단/);
  assert.match(p, /\[참고\] 다른 기사: 참고 문단/);
});
