import { test } from "node:test";
import assert from "node:assert/strict";
import { dragStop } from "../../src/lib/dragScroll.ts";

const stops = [0, 272, 495]; // 마지막 카드는 목록 끝에서 멈춘다

test("마우스 끌기: 조금만 끌어도 끈 방향으로 한 장 넘어간다", () => {
  assert.equal(dragStop(stops, 0, 60), 272);
  assert.equal(dragStop(stops, 272, 210), 0);
});

test("마우스 끌기: 아주 조금이면 제자리로", () => {
  assert.equal(dragStop(stops, 0, 20), 0);
  assert.equal(dragStop(stops, 272, 290), 272);
});

test("마우스 끌기: 길게 끌면 가까운 카드로, 끝을 넘지 않는다", () => {
  assert.equal(dragStop(stops, 0, 480), 495);
  assert.equal(dragStop(stops, 495, 495), 495);
  assert.equal(dragStop(stops, 0, 0), 0);
  assert.equal(dragStop([], 0, 30), 30);
});
