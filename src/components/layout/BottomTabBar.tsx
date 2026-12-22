"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import { openFlowLogin } from "@/components/ui/FlowLogin";
import { useSession } from "@/store/session";

type TabId = "articles" | "flow" | "library" | "my";

const TABS: { id: TabId; label: string; href: string }[] = [
  { id: "articles", label: "전체 기사", href: "/articles" },
  { id: "flow", label: "산업 흐름", href: "/timeline" },
  { id: "library", label: "보관함", href: "/library" },
  { id: "my", label: "내 설정", href: "/my" },
];

/**
 * 지금 화면이 어느 탭에 속하는지 (와이어프레임 v2).
 * 전체 기사 목록과 거기서 연 기사는 '전체 기사', 내 설정·관심 산업 설정은 '내 설정', 나머지 흐름 화면은 '산업 흐름'.
 */
export function activeTab(pathname: string, from: string | null): TabId | null {
  if (pathname === "/" || pathname.startsWith("/login")) return null;
  if (pathname === "/articles") return "articles";
  if (pathname.startsWith("/articles/")) return from?.startsWith("/articles") ? "articles" : "flow";
  if (pathname.startsWith("/library")) return "library";
  if (pathname.startsWith("/my") || pathname.startsWith("/onboarding")) return "my";
  return "flow";
}

/**
 * 하단 탭 바 (와이어프레임 v2): 흰 바탕 70px, 위에 1px 회색 구분선(콘텐츠 폭 320).
 * 탭 4칸 같은 폭, 글자 14px. 선택한 탭은 굵은 글자 + 구분선 위 74×3 검은 표시.
 * 로그인하지 않았으면 '산업 흐름'을 눌렀을 때 02 로그인 안내를 띄운다.
 */
export function BottomTabBar() {
  const pathname = usePathname();
  const from = useSearchParams().get("from");
  const session = useSession();
  const active = activeTab(pathname, from);
  if (!active) return null;
  const member = session?.mode === "member";
  return (
    <>
      {/* 고정된 탭 바(70px)에 마지막 내용이 가리지 않게 자리를 비운다 */}
      <div aria-hidden className="h-[calc(70px+env(safe-area-inset-bottom))] shrink-0" />
      <nav
        aria-label="주요 메뉴"
        className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-[393px] bg-paper px-5 pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="grid h-[70px] grid-cols-4 border-t border-line">
          {TABS.map((t) => {
            const on = t.id === active;
            return (
              <li key={t.id} className="relative flex justify-center">
                {on && <span aria-hidden className="absolute -top-0.5 h-[3px] w-[74px] bg-ink" />}
                <Link
                  href={t.href}
                  aria-current={on ? "page" : undefined}
                  onClick={(e) => {
                    if (t.id === "flow" && session !== undefined && !member) {
                      e.preventDefault();
                      openFlowLogin("/timeline");
                    }
                  }}
                  className={cn(
                    "flex h-full w-full justify-center pt-[22px] text-[14px] leading-[20px] tracking-[-0.02em] active:opacity-60",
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
