import { test } from "node:test";
import assert from "node:assert/strict";
import { briefingHref, firstSentence, newsAge } from "../../src/lib/briefing.ts";

test("알림 시점: 오늘·어제·n일 전, 일주일이 넘으면 날짜", () => {
  assert.equal(newsAge("2026-12-22", "2026-12-22"), "오늘");
  assert.equal(newsAge("2026-12-21", "2026-12-22"), "어제");
  assert.equal(newsAge("2026-12-15", "2026-12-22"), "7일 전");
  assert.equal(newsAge("2026-12-14", "2026-12-22"), "12.14");
  assert.equal(newsAge("2026-12-31", "2027-01-02"), "2일 전");
});

test("알림 시점: 오늘보다 뒤이거나 달까지만 있는 날짜는 그대로 날짜로", () => {
  assert.equal(newsAge("2026-12-23", "2026-12-22"), "12.23");
  assert.equal(newsAge("2026-12", "2026-12-22"), "12월");
});

test("브리핑 한 문장: 첫 문장만, 소수점에서는 끊지 않는다", () => {
  assert.equal(firstSentence("매출이 3.5% 늘었다. 이익은 줄었다."), "매출이 3.5% 늘었다.");
  assert.equal(firstSentence("한 문장뿐이다."), "한 문장뿐이다.");
  assert.equal(firstSentence("마침표가 없는 요약"), "마침표가 없는 요약");
});

test("브리핑 주소: 기사를 고르면 그 카드 위치까지", () => {
  assert.equal(briefingHref("ai"), "/briefing?industry=ai");
  assert.equal(briefingHref("ai", "a1"), "/briefing?industry=ai#news-a1");
});
