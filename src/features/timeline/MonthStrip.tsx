"use client";

import { useRef, type KeyboardEvent, type PointerEvent } from "react";
import { cn } from "@/lib/utils";
import { monthWindow } from "@/lib/home";

const SWIPE = 40;

/**
 * 월 선택 (와이어프레임 v2 03·13~16): 회색 막대 320×64(반경 12)에 다섯 칸(각 64px).
 * 가운데가 고른 달(23px 굵게, 74×64 진한 회색 배경), 바로 옆 17px, 두 칸 옆 14px 흐린 글자.
 * 좌우로 밀거나 달을 눌러 고른다. 가장 최근 달을 골랐으면 오른쪽 빈칸에 '← 이전 달' 안내를 둔다.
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
  /** home = 03·13~16 (64px, 거리별 글자 크기, '← 이전 달' 안내) / keyword = 07 (58px, 나머지 달 모두 14px) */
  variant?: "home" | "keyword";
}) {
  const slots = monthWindow(months, selected);
  const index = months.indexOf(selected);
  const start = useRef<number | null>(null);
  // 민 직후 손을 뗀 칸의 click 이 고른 달을 덮어쓰지 않게 한다
  const swiped = useRef(false);

  const go = (d: number) => {
    const next = months[index + d];
    if (next) onSelect(next);
  };

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      go(1);
    }
  }

  function onPointerDown(e: PointerEvent) {
    start.current = e.clientX;
    swiped.current = false;
  }
  function onPointerUp(e: PointerEvent) {
    if (start.current === null) return;
    const dx = e.clientX - start.current;
    start.current = null;
    // 왼쪽으로 밀면 다음 달, 오른쪽으로 밀면 이전 달
    if (Math.abs(dx) >= SWIPE) swiped.current = true;
    if (dx <= -SWIPE) go(1);
    else if (dx >= SWIPE) go(-1);
  }

  const latest = index === months.length - 1 && variant === "home";
  const keyword = variant === "keyword";

  return (
    <div
      role="group"
      aria-label={`월 선택, ${label(selected)} 선택됨. 좌우 화살표로 바꿀 수 있어요`}
      tabIndex={0}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => (start.current = null)}
      className={cn(
        "relative grid touch-pan-y grid-cols-5 bg-surface select-none",
        keyword ? "h-[58px] rounded-[10px]" : "h-16 rounded-lg",
      )}
    >
      {slots.map((m, i) => {
        const d = i - 2;
        if (!m) {
          // 가장 최근 달이면 오른쪽 첫 빈칸에 '← 이전 달' 안내 (와이어프레임 03)
          if (latest && d === 1)
            return (
              <span key={i} aria-hidden className="col-span-2 flex items-center justify-center t-tiny text-ink-2">
                ← 이전 달
              </span>
            );
          if (latest && d === 2) return null;
          return <span key={i} aria-hidden />;
        }
        const on = d === 0;
        return (
          <button
            key={m}
            type="button"
            tabIndex={-1}
            aria-pressed={on}
            aria-label={label(m)}
            onClick={() => {
              if (swiped.current) {
                swiped.current = false;
                return;
              }
              onSelect(m);
            }}
            className={cn(
              "relative flex items-center justify-center tracking-[-0.02em]",
              on &&
                cn(
                  "z-10 -mx-[5px] bg-highlight font-bold text-ink",
                  keyword ? "rounded-[10px] text-[22px] leading-[32px]" : "rounded-[11px] text-[23px] leading-[34px]",
                ),
              !on && keyword && "text-[14px] leading-[20px] text-ink-2",
              !keyword && Math.abs(d) === 1 && "text-[17px] leading-[25px] text-ink-mid",
              !keyword && Math.abs(d) === 2 && "text-[14px] leading-[20px] text-ink-faint",
            )}
          >
            {Number(m.slice(5, 7))}월
          </button>
        );
      })}
    </div>
  );
}

function label(m: string) {
  return `${m.slice(0, 4)}년 ${Number(m.slice(5, 7))}월`;
}
