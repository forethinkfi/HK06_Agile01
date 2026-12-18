"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Dropdown } from "@/components/ui";
import { cn } from "@/lib/utils";
import type { Industry } from "@/types/domain";

/**
 * 하단 탭 '산업 흐름' 화면의 헤더 (v1.7 §07 · 02).
 * 왼쪽 '어떤 뉴스를 찾아볼까요?', 오른쪽 '관심 설정'(label/medium, action/link).
 */
export function IndustryHeader() {
  return (
    <header className="app-header">
      <h1 className="t-heading-md">어떤 뉴스를 찾아볼까요?</h1>
      <Link href="/onboarding" className="touch-48 shrink-0 t-label-md text-link active:opacity-70">
        관심 설정
      </Link>
    </header>
  );
}

/**
 * 산업 선택 드롭다운 (353×52). 지금 MVP 는 반도체만 흐름이 있어 나머지는 '준비 중'.
 */
export function IndustryPicker({ industries, current }: { industries: Industry[]; current: Industry }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  return (
    <>
      <Dropdown label="산업 선택" value={current.name} onClick={() => setOpen(true)} />
      <BottomSheet open={open} onClose={() => setOpen(false)} title="산업 선택">
        <ul className="flex flex-col">
          {industries.map((i) => {
            const active = i.id === current.id;
            return (
              <li key={i.id}>
                <button
                  type="button"
                  disabled={!i.hasFlow}
                  aria-current={active}
                  onClick={() => {
                    setOpen(false);
                    if (!active) router.push(`/timeline?industry=${encodeURIComponent(i.id)}`);
                  }}
                  className={cn(
                    "flex h-12 w-full items-center justify-between rounded-md px-3 t-label-lg active:bg-neutral-200 disabled:text-ink-3",
                    active && "bg-neutral-200",
                  )}
                >
                  <span>
                    {active && <span aria-hidden>✓ </span>}
                    {i.name}
                  </span>
                  {!i.hasFlow && <span className="t-label-sm text-ink-3">준비 중</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </BottomSheet>
    </>
  );
}
