import Link from "next/link";
import type { ReactNode } from "react";

/**
 * 화면 헤더 (와이어프레임 v2): 높이 64, 제목 19px 굵게, 아래 1px 회색 구분선.
 * back 이 있으면 '‹  제목' 모양의 뒤로 가기 링크가 제목이 된다. right 에는 보조 글자나 돋보기를 둔다.
 */
export function TopBar({ back, title, right }: { back?: { href: string; label: string }; title?: ReactNode; right?: ReactNode }) {
  return (
    <header className="app-header">
      {back ? (
        <Link href={back.href} className="touch-48 flex min-w-0 items-center gap-3 t-screen active:opacity-60">
          <span aria-hidden>‹</span>
          <span className="truncate">{back.label}</span>
        </Link>
      ) : (
        <h1 className="min-w-0 t-screen">{title}</h1>
      )}
      <div className="flex shrink-0 items-center gap-4">{right}</div>
    </header>
  );
}

/** 헤더 오른쪽 보조 글자 (13px 굵게, 보조 색) */
export const headerAsideClass = "t-small font-bold text-ink-2";
