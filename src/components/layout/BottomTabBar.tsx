"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Newspaper, RouteArrowRight, ShoppingBag, UserRound, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { openFlowLogin } from "@/components/ui/FlowLogin";
import { useSession } from "@/store/session";
import { usePrefs } from "@/store/prefs";

type TabId = "articles" | "flow" | "library" | "my";

const TABS: { id: TabId; label: string; href: string; icon: LucideIcon }[] = [
  { id: "articles", label: "전체기사", href: "/articles", icon: Newspaper },
  { id: "flow", label: "산업흐름", href: "/timeline", icon: RouteArrowRight },
  { id: "library", label: "보관함", href: "/library", icon: ShoppingBag },
  { id: "my", label: "내 설정", href: "/my", icon: UserRound },
];

/**
 * 지금 화면이 어느 탭에 속하는지 (와이어프레임 v2).
 * 전체 기사 목록과 거기서 연 기사는 '전체 기사', 내 설정·관심 산업 설정은 '내 설정', 나머지 흐름 화면은 '월별 뉴스'.
 */
export function activeTab(pathname: string, from: string | null): TabId | null {
  if (pathname === "/" || pathname.startsWith("/login")) return null;
  if (pathname === "/articles") return "articles";
  if (pathname.startsWith("/articles/")) return from?.startsWith("/articles") ? "articles" : "flow";
  if (pathname.startsWith("/library")) return "library";
  // 산업흐름 탭에서 관심 산업을 고르러 온 관심 산업 설정은 '산업흐름' (from=flow)
  if (pathname.startsWith("/onboarding") && from === "flow") return "flow";
  if (pathname.startsWith("/my") || pathname.startsWith("/onboarding")) return "my";
  return "flow";
}

/**
 * 하단 탭 바 (Figma '바뀐 새 섹션' NAV_Bottom): 본체 300 폭을 가운데, 화면 아래에서 20px 위에 둔다. 바탕은 종이색, 위쪽은 찢어진 종이 가장자리.
 * 탭 4칸 같은 폭. 칸마다 위에서부터 24×4 표식 · 8 · 24px 루시드 아이콘 · 8 · 이름(12/700). 높이 61.
 * 선택한 탭은 코발트 표식·아이콘·이름, 나머지는 회색.
 * 표식은 하나만 두고, 탭을 누르면 누른 탭 위로 미끄러져 따라간다 (화면이 바뀌기 전에 먼저 움직인다).
 * 로그인하지 않았으면 '산업흐름'을 눌렀을 때 02 로그인 안내를 띄운다.
 * 관심 산업을 아직 고르지 않은 회원이 '산업흐름'을 누르면 관심 산업 설정(저장하고 산업흐름 보기)을 먼저 연다.
 */
export function BottomTabBar() {
  const pathname = usePathname();
  const from = useSearchParams().get("from");
  const session = useSession();
  const prefs = usePrefs();
  const active = activeTab(pathname, from);
  // 누른 탭: 주소가 바뀌기 전에 표식을 먼저 옮긴다. 주소가 바뀌면 실제 탭을 따른다
  const [pressed, setPressed] = useState<{ id: TabId; from: string } | null>(null);
  // 화면이 바뀌면 누른 탭 기억을 지운다. 지우지 않으면 같은 화면으로 다시 돌아왔을 때
  // (예: 산업흐름에서 '전체기사'를 누른 뒤 'AI 산업 흐름 보기'로 산업흐름에 돌아옴) 예전 탭이 켜진다
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setPressed(null);
  }
  if (!active) return null;
  const shown = pressed && pressed.from === pathname ? pressed.id : active;
  const shownIndex = TABS.findIndex((t) => t.id === shown);
  const member = session?.mode === "member";
  return (
    <>
      {/* 고정된 탭 바(56px)와 그 위 찢긴 가장자리에 마지막 내용이 가리지 않게 자리를 비운다 */}
      <div aria-hidden className="h-[calc(92px+env(safe-area-inset-bottom))] shrink-0" />
      <nav
        aria-label="주요 메뉴"
        className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-[393px] torn-bottom px-5 pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="relative mx-auto mb-2 grid h-12 w-[300px] grid-cols-4">
          {/* 칸 폭 75px, 표식 24px → 칸 가운데는 25.5px. 칸 사이를 미끄러져 옮긴다 */}
          <span
            aria-hidden
            className="pointer-events-none absolute top-0 left-[25.5px] h-1 w-6 bg-link transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
            style={{ transform: `translateX(${shownIndex * 75}px)` }}
          />
          {TABS.map((t) => {
            const on = t.id === active;
            return (
              <li key={t.id} className="flex justify-center">
                <Link
                  href={t.id === "flow" && member && prefs && prefs.subscriptions.length === 0 ? "/onboarding?from=flow" : t.href}
                  aria-current={on ? "page" : undefined}
                  onClick={(e) => {
                    if (t.id === "flow" && session !== undefined && !member) {
                      e.preventDefault();
                      openFlowLogin("/timeline");
                      return;
                    }
                    setPressed({ id: t.id, from: pathname });
                  }}
                  className={cn(
                    "flex h-full w-full flex-col items-center gap-1 pt-2 active:text-link",
                    "transition-colors duration-300 motion-reduce:transition-none",
                    t.id === shown ? "text-link" : "text-ink-2",
                  )}
                >
                  <t.icon aria-hidden size={20} />
                  <span className="text-[10px] leading-[14px] font-bold">{t.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
