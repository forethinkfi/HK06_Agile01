import { test } from "node:test";
import assert from "node:assert/strict";
import { safeReturnPath } from "../../src/lib/http.ts";

test("앱 안 경로만 돌아갈 주소로 허용한다", () => {
  assert.equal(safeReturnPath("/events/e2601"), "/events/e2601");
  assert.equal(safeReturnPath("/search?q=%EC%82%BC%EC%84%B1&scope=all"), "/search?q=%EC%82%BC%EC%84%B1&scope=all");
  assert.equal(safeReturnPath(["/library", "/x"]), "/library");
});

test("외부로 나가는 주소는 거부한다", () => {
  for (const bad of [
    undefined,
    "",
    "https://evil.invalid",
    "//evil.invalid",
    "/" + String.fromCharCode(92) + "evil.invalid", // 역슬래시
    "/\t/evil.invalid", // Codex 재현: %2F%09%2Fevil.invalid
    "/\n/evil.invalid",
    "/ /evil.invalid",
    "/%09/evil.invalid".replace("%09", "\u0009"),
    "javascript:alert(1)",
    "/x/..//evil.invalid", // Codex 3차 재현: 정리 뒤 //evil.invalid
    "/a/b/../..//evil.invalid",
    "/%2e%2e//evil.invalid",
    "/" + "a".repeat(400),
  ]) {
    assert.equal(safeReturnPath(bad), null, JSON.stringify(bad));
  }
});
