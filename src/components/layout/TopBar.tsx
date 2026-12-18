import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";

/**
 * 화면 헤더 (v1.7 헤더): 뒤로가기 24px + heading/medium 제목 + 오른쪽 슬롯, 아래 차콜 2px 구분선.
 * back 이 있으면 뒤로 가기 링크의 레이블이 제목이 된다.
 */
export function TopBar({ back, title, right }: { back?: { href: string; label: string }; title?: string; right?: ReactNode }) {
  return (
    <header className="app-header">
      {back ? (
        <Link href={back.href} className="touch-48 flex h-8 min-w-0 items-center gap-2 t-heading-md active:text-action-pressed">
          <ArrowLeft aria-hidden size={24} className="shrink-0" />
          <span className="truncate">{back.label}</span>
        </Link>
      ) : (
        <h1 className="t-heading-md">{title}</h1>
      )}
      <div className="flex shrink-0 items-center gap-3">{right}</div>
    </header>
  );
}
