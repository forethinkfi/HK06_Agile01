import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

/**
 * 화면 헤더 (Figma TITLE_Page, 디자인 시스템 v1.22): 제목은 가운데, 뒤로가기(<)는 왼쪽, 보조 아이콘은 오른쪽.
 * 제목 글꼴은 t-page(Noto Sans KR 24 Bold). 아래는 찢어진 종이 가장자리.
 * back 이 있으면 왼쪽에 24px 뒤로가기 링크를 두고 back.label 을 제목으로 쓴다(title 을 주면 title 이 제목).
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
      <div className="flex w-6 shrink-0 items-center">
        {back && (
          <Link href={back.href} aria-label="뒤로 가기" className="touch-48 flex items-center text-ink active:text-action-pressed">
            <ChevronLeft aria-hidden size={24} strokeWidth={2} />
          </Link>
        )}
      </div>
      <h1 className={headerTitleSlotClass}>
        <span className="min-w-0 truncate t-page">{title ?? back?.label}</span>
      </h1>
      <div className="flex min-w-6 shrink-0 items-center justify-end gap-4">{right}</div>
      {deco}
    </header>
  );
}

/** 헤더 가운데 제목 자리 (드롭다운 같은 버튼을 제목으로 쓸 때). TopBar 와 같은 위치·폭 */
export const headerTitleSlotClass = "absolute inset-x-[64px] bottom-6 flex h-8 items-center justify-center";

/** 헤더 오른쪽 보조 글자 (label/small 12, 보조 색) */
export const headerAsideClass = "t-label-sm text-ink-2";
