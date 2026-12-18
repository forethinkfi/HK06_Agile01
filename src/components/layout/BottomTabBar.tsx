"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bookmark, ChartNoAxesGantt, Newspaper, User, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type TabId = "articles" | "flow" | "library" | "my";

const TABS: { id: TabId; label: string; href: string; icon: LucideIcon }[] = [
  { id: "articles", label: "전체 기사", href: "/articles", icon: Newspaper },
  { id: "flow", label: "산업 흐름", href: "/timeline", icon: ChartNoAxesGantt },
  { id: "library", label: "보관함", href: "/library", icon: Bookmark },
  { id: "my", label: "마이", href: "/my", icon: User },
];

/** 지금 화면이 어느 탭에 속하는지. 홈·기사·검색은 '전체 기사'(v1.7 §07), 월별 흐름·사건은 '산업 흐름' */
export function activeTab(pathname: string): TabId | null {
  if (pathname === "/" || pathname.startsWith("/onboarding") || pathname.startsWith("/login")) return null;
  if (pathname.startsWith("/home") || pathname.startsWith("/articles") || pathname.startsWith("/search")) return "articles";
  if (pathname.startsWith("/library")) return "library";
  if (pathname.startsWith("/my")) return "my";
  return "flow";
}

/**
 * 하단바 (v1.7 §06): 300×56, 반경 8, 반투명 페이퍼 글래스. 화면 가운데, 하단에서 20px 위에 띄운다.
 * 아이콘 셀 24×36 = 상단 표식 24×4 + 간격 8 + 아이콘 24. 셀 사이 40px, 좌우 패딩 32px.
 * 선택 항목은 코발트 표식 + 코발트 아이콘, 나머지는 회색 아이콘. 레이블은 화면 낭독기용으로 둔다.
 */
export function BottomTabBar() {
  const pathname = usePathname();
  const active = activeTab(pathname);
  if (!active) return null;
  return (
    <>
      {/* 떠 있는 하단바(56 + 아래 20)에 마지막 내용이 가리지 않게 자리를 비운다 */}
      <div aria-hidden className="h-[100px] shrink-0" />
      <nav
        aria-label="주요 메뉴"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center pb-[calc(20px+env(safe-area-inset-bottom))]"
      >
        <ul className="glass-bar pointer-events-auto flex h-14 w-[300px] items-center justify-between rounded-md px-8">
          {TABS.map((t) => {
            const on = t.id === active;
            const Icon = t.icon;
            return (
              <li key={t.id}>
                <Link
                  href={t.href}
                  aria-current={on ? "page" : undefined}
                  aria-label={t.label}
                  className="touch-48 flex h-9 w-6 flex-col items-center gap-2"
                >
                  <span aria-hidden className={cn("block h-1 w-6", on ? "bg-link" : "bg-transparent")} />
                  <Icon aria-hidden size={24} strokeWidth={2} className={on ? "text-link" : "text-neutral-500"} />
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
