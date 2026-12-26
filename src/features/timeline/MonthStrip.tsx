"use client";

import { useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { cn } from "@/lib/utils";
import { monthIndexAfterDrag } from "@/lib/home";

/** 이만큼 움직이면 누르기가 아니라 밀기로 본다 */
const DRAG_START = 6;
/** 띠 안쪽 한 화면에 보이는 칸 수 */
const CELLS = 5;

/**
 * 월 선택 (v1.15 '월, 사건 다이얼' 가로형): 흰 패널(모서리 8·그림자·안쪽 16) 안에 52px 월 버튼 다섯 칸.
 * 가운데 고른 달은 차콜 프라이머리, 바로 옆 달은 종이색, 그 바깥 달은 action/disabled(#DDDEDC) 글자 (Figma DIAL Type=Month 1478:15347).
 * 손가락·마우스로 밀면 달 이름이 따라 움직이고, 놓으면 가장 가까운 달이 가운데에 맞춰진다.
 * 달을 누르거나 좌우 화살표로도 고른다. 가장 최근 달을 골랐으면 오른쪽 빈칸에 '← 이전 달', 첫 달을 골랐으면 왼쪽 빈칸에 '다음 달 →' 안내를 둔다.
 */
export function MonthStrip({
  months,
  selected,
  onSelect,
  variant = "home",
}: {
  months: string[];
  selected: string;
  onSelect: (month: string) => void;
  /** home = 03·13~16 ('← 이전 달' 안내) / keyword = 07 (안내 없음) */
  variant?: "home" | "keyword";
}) {
  const index = months.indexOf(selected);
  const last = months.length - 1;
  const track = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; id: number } | null>(null);
  // 민 직후 손을 뗀 칸의 click 이 고른 달을 덮어쓰지 않게 한다
  const swiped = useRef(false);
  // 미는 중이면 움직인 거리(px)와 지금 놓으면 고를 달, 아니면 null
  const [drag, setDrag] = useState<{ dx: number; over: number } | null>(null);
  const active = drag?.over ?? index;

  const cellWidth = () => (track.current?.offsetWidth ?? 0) / CELLS;

  const go = (d: number) => {
    const next = months[index + d];
    if (next) onSelect(next);
  };

  /** 밀기를 그만두고 고른 달로 돌아간다 */
  function endDrag() {
    start.current = null;
    setDrag(null);
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    endDrag(); // 밀던 중이면 기준 달이 바뀌어 튀므로 밀기를 취소한다
    e.currentTarget.focus({ preventScroll: true }); // 눌렀던 달이 띠 밖으로 나가도 포커스가 남게
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      go(1);
    }
  }

  function onPointerDown(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0) return;
    start.current = { x: e.clientX, id: e.pointerId };
    swiped.current = false;
  }
  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    if (start.current?.id !== e.pointerId) return;
    if (e.buttons === 0) return endDrag(); // 띠 밖에서 이미 버튼을 뗐다
    const dx = e.clientX - start.current.x;
    if (!swiped.current) {
      if (Math.abs(dx) < DRAG_START) return;
      swiped.current = true;
      e.currentTarget.setPointerCapture(e.pointerId); // 띠 밖으로 나가도 계속 따라온다
    }
    // 첫 달·마지막 달을 지나면 뻑뻑하게 조금만 움직인다
    const cell = cellWidth();
    const min = -(last - index) * cell;
    const max = index * cell;
    setDrag({
      dx: dx < min ? min + (dx - min) * 0.25 : dx > max ? max + (dx - max) * 0.25 : dx,
      over: monthIndexAfterDrag(index, dx, cell, months.length), // 지금 놓으면 고를 달
    });
  }
  function onPointerUp(e: PointerEvent) {
    if (start.current?.id !== e.pointerId) return;
    const dx = e.clientX - start.current.x;
    endDrag();
    if (swiped.current) go(monthIndexAfterDrag(index, dx, cellWidth(), months.length) - index);
  }
  // 세로 스크롤로 바뀌는 등 밀기가 끊겼을 때. 다른 손가락의 취소는 무시한다
  function onPointerCancel(e: PointerEvent) {
    if (start.current?.id !== e.pointerId) return;
    swiped.current = false;
    endDrag();
  }
  function onClickCapture(e: MouseEvent) {
    if (!swiped.current) return;
    swiped.current = false;
    if (e.detail === 0) return; // 스크린 리더·키보드로 누른 것은 민 직후의 click 이 아니다
    e.preventDefault();
    e.stopPropagation();
  }

  return (
    <div
      role="group"
      aria-label={`월 선택, ${label(selected)} 선택됨. 밀거나 좌우 화살표로 바꿀 수 있어요`}
      tabIndex={0}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onLostPointerCapture={onPointerCancel}
      onClickCapture={onClickCapture}
      className={cn(
        "relative h-[84px] touch-pan-y rounded-md bg-card p-4 shadow-default select-none",
        drag === null ? "cursor-grab" : "cursor-grabbing",
      )}
    >
      {/* 띠 밖으로 나간 달은 가린다. 움직임은 transform 으로만 하므로 스크롤되지 않는 clip 을 쓴다 */}
      <div className="relative h-full overflow-clip">
        <div
          ref={track}
          className={cn(
            "relative flex h-full",
            drag === null && "transition-transform duration-300 ease-out motion-reduce:transition-none",
          )}
          style={{ transform: `translateX(calc(${(2 - index) * (100 / CELLS)}% + ${drag?.dx ?? 0}px))` }}
        >
          {/* 첫 달을 골랐으면 왼쪽 빈 두 칸에 '다음 달 →' 안내 (마지막 달의 '← 이전 달'과 짝). 띠 왼쪽 바깥(-40%)에 붙는다 */}
          {variant === "home" && index === 0 && last > 0 && (
            <span aria-hidden className="absolute top-0 right-full flex h-full w-[40%] items-center justify-center t-tiny text-ink-2">
              다음 달 →
            </span>
          )}
          {months.map((m, i) => (
            <button
              key={m}
              type="button"
              tabIndex={-1}
              aria-pressed={i === index}
              aria-label={label(m)}
              aria-hidden={Math.abs(i - index) > 2 || undefined} // 띠 밖의 달은 읽지 않는다
              onClick={() => onSelect(m)}
              className="flex w-1/5 shrink-0 cursor-[inherit] items-center justify-center px-1"
            >
              <span
                className={cn(
                  "flex h-[52px] w-full items-center justify-center rounded-md t-label-lg transition-colors",
                  i === active ? "bg-inverse text-white" : Math.abs(i - active) === 1 ? "bg-paper text-ink" : "text-action-disabled",
                )}
              >
                {Number(m.slice(5, 7))}월
              </span>
            </button>
          ))}
          {variant === "home" && index === last && (
            <span aria-hidden className="flex w-2/5 shrink-0 items-center justify-center t-tiny text-ink-2">
              ← 이전 달
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function label(m: string) {
  return `${m.slice(0, 4)}년 ${Number(m.slice(5, 7))}월`;
}
