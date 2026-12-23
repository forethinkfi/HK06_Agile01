"use client";

import { useRef, type DragEvent, type MouseEvent, type PointerEvent } from "react";
import { dragStop } from "@/lib/dragScroll";

/** 이만큼(px) 움직여야 끌기로 본다. 그 전에는 그냥 누르기 */
const DRAG_START = 6;
/** 카드에 맞춰 멈추는 움직임이 끝났다고 보는 시간(ms) */
const SETTLE_MS = 450;

/**
 * 가로로 넘기는 목록을 마우스로도 끌 수 있게 한다. 터치·터치패드·휠은 브라우저 기본 스크롤에 맡긴다.
 * 끈 직후의 click 은 막아 카드 링크가 열리지 않는다. 목록 요소에 {...useDragScroll()} 로 붙인다.
 */
export function useDragScroll<T extends HTMLElement>() {
  const start = useRef<{ x: number; left: number; id: number } | null>(null);
  const dragged = useRef(false);
  const timer = useRef<number | undefined>(undefined);

  /** 카드에 맞춰 멈추는 목록이면 가까운 카드로 옮긴 뒤 스냅을 되돌린다 */
  function settle(el: T, from: number) {
    const max = el.scrollWidth - el.clientWidth;
    const items = [...el.children] as HTMLElement[];
    const stops = items.map((c) => Math.min(c.offsetLeft - items[0].offsetLeft, max));
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: dragStop(stops, from, el.scrollLeft), behavior: calm ? "auto" : "smooth" });
    timer.current = window.setTimeout(() => {
      el.style.scrollSnapType = "";
    }, SETTLE_MS);
  }

  function finish(e: PointerEvent<T>) {
    const s = start.current;
    if (s?.id !== e.pointerId) return;
    start.current = null;
    if (e.currentTarget.style.scrollSnapType) settle(e.currentTarget, s.left);
  }

  return {
    onPointerDown(e: PointerEvent<T>) {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      window.clearTimeout(timer.current);
      dragged.current = false;
      start.current = { x: e.clientX, left: e.currentTarget.scrollLeft, id: e.pointerId };
    },
    onPointerMove(e: PointerEvent<T>) {
      const s = start.current;
      if (s?.id !== e.pointerId) return;
      if (e.buttons === 0) return finish(e); // 목록 밖에서 이미 버튼을 뗐다
      const el = e.currentTarget;
      const dx = e.clientX - s.x;
      if (!dragged.current) {
        if (Math.abs(dx) < DRAG_START) return;
        dragged.current = true;
        el.setPointerCapture(e.pointerId); // 목록 밖으로 나가도 계속 따라온다
        // 끄는 동안에는 카드에 달라붙지 않게 스냅을 잠시 끈다
        if (getComputedStyle(el).scrollSnapType !== "none") el.style.scrollSnapType = "none";
      }
      el.scrollLeft = s.left - dx;
    },
    onPointerUp: finish,
    onPointerCancel: finish,
    onLostPointerCapture: finish,
    onClickCapture(e: MouseEvent<T>) {
      if (!dragged.current) return;
      dragged.current = false;
      if (e.detail === 0) return; // 키보드·스크린 리더로 누른 것은 끈 직후의 click 이 아니다
      e.preventDefault();
      e.stopPropagation();
    },
    // 링크를 끌 때 브라우저가 주소를 끌어 가는 기본 동작을 막는다
    onDragStart(e: DragEvent<T>) {
      e.preventDefault();
    },
  };
}
