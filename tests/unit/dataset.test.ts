import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { currentIndustryId, currentSubscriptions } from "../../src/lib/industryId.ts";
import type { Article, Industry, IssueEvent } from "../../src/types/domain.ts";

const data = JSON.parse(readFileSync(new URL("../../src/data/fallback/ai.json", import.meta.url), "utf8")) as {
  industries: Industry[];
  articles: Article[];
  events: IssueEvent[];
};

test("대체 데이터: 기본 산업은 AI, 흐름이 있는 산업은 AI·모빌리티", () => {
  assert.equal(data.industries[0].id, "ai");
  assert.deepEqual(data.industries.filter((i) => i.hasFlow).map((i) => i.name), ["AI", "모빌리티"]);
  assert.ok(data.industries.every((i) => i.name !== "반도체"));
});

test("대체 데이터: 사건이 쓰는 기사는 모두 있고 산업이 같다", () => {
  const byId = new Map(data.articles.map((a) => [a.id, a]));
  assert.equal(byId.size, 296);
  assert.equal(data.events.length, 57);
  for (const e of data.events) {
    for (const id of [...e.articles.map((l) => l.articleId), ...e.timeline.flatMap((s) => s.articleIds)]) {
      assert.equal(byId.get(id)?.industryId, e.industryId, `${e.id} ${id}`);
    }
    const days = e.timeline.map((s) => s.period);
    assert.deepEqual(days, [...days].sort());
  }
});

test("저장된 예전 산업은 지금 산업으로 바꾸고 겹치면 하나만", () => {
  const ids = (list: string[]) => currentSubscriptions(list.map((industryId) => ({ industryId }))).map((x) => x.industryId);
  assert.deepEqual(ids(["semiconductor", "autonomous", "jobs", "gemini", "auto", "bio"]), ["auto", "ai", "bio"]);
  assert.equal(currentIndustryId("semiconductor"), null);
  assert.equal(currentIndustryId("ai"), "ai");
});
