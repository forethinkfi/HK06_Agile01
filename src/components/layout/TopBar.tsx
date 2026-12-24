import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

/**
 * 화면 헤더 (와이어프레임 v2): 높이 64, 제목 19px 굵게, 아래는 찢어진 종이 가장자리.
 * back 이 있으면 '<  제목' 모양(24px 뒤로가기 아이콘)의 뒤로 가기 링크가 제목이 된다. right 에는 보조 글자나 돋보기를 둔다.
 */
export function TopBar({
  back,
  title,
  right,
  deco,
}: {
  back?: { href: string; label: string };
  title?: ReactNode;
  right?: ReactNode;
  /** 제목 위에 걸치는 꾸밈 (두더지 등). 헤더 기준으로 절대 위치 */
  deco?: ReactNode;
}) {
  return (
    <header className="app-header torn-top">
      {back ? (
        <Link href={back.href} className="touch-48 flex min-w-0 items-center gap-3 t-screen active:text-action-pressed">
          <ChevronLeft aria-hidden size={24} strokeWidth={2} className="shrink-0" />
          <span className="truncate">{back.label}</span>
        </Link>
      ) : (
        <h1 className="min-w-0 t-screen">{title}</h1>
      )}
      <div className="flex shrink-0 items-center gap-4">{right}</div>
      {deco}
    </header>
  );
}

/** 헤더 오른쪽 보조 글자 (label/small 12, 보조 색) */
export const headerAsideClass = "t-label-sm text-ink-2";
