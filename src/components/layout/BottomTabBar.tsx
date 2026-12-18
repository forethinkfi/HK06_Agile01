"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

type TabId = "articles" | "flow" | "library" | "my";

const TABS: { id: TabId; label: string; href: string }[] = [
  { id: "articles", label: "전체 기사", href: "/articles" },
  { id: "flow", label: "산업 흐름", href: "/" },
  { id: "library", label: "보관함", href: "/library" },
  { id: "my", label: "마이", href: "/my" },
];

/** 지금 화면이 어느 탭에 속하는지. 기사·검색은 '전체 기사', 홈·월별 흐름·사건은 '산업 흐름' */
export function activeTab(pathname: string): TabId | null {
  if (pathname.startsWith("/onboarding") || pathname.startsWith("/login")) return null;
  if (pathname.startsWith("/articles") || pathname.startsWith("/search")) return "articles";
  if (pathname.startsWith("/library")) return "library";
  if (pathname.startsWith("/my")) return "my";
  return "flow";
}

/**
 * 하단 탭 바. 390px 화면 폭에 맞춰 아래에 고정한다.
 * 선택한 탭은 위쪽 막대와 굵은 글자로 표시한다 (색만으로 구분하지 않는다).
 */
export function BottomTabBar() {
  const pathname = usePathname();
  const active = activeTab(pathname);
  if (!active) return null;
  return (
    <>
      {/* 고정된 탭 바에 마지막 내용이 가리지 않게 자리를 비운다 */}
      <div aria-hidden className="h-16 shrink-0" />
      <nav
        aria-label="주요 메뉴"
        className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-[390px] border-t border-neutral-300 bg-paper pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="grid h-16 grid-cols-4">
          {TABS.map((t) => {
            const on = t.id === active;
            return (
              <li key={t.id} className="relative">
                {on && <span aria-hidden className="absolute inset-x-3 top-0 h-[3px] rounded-b bg-ink" />}
                <Link
                  href={t.href}
                  aria-current={on ? "page" : undefined}
                  className={cn(
                    "flex h-full items-center justify-center t-label-md active:bg-neutral-200",
                    on ? "font-bold text-ink" : "text-ink-2",
                  )}
                >
                  {t.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
