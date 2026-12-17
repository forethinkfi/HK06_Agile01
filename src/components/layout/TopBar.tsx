import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronLeft } from "lucide-react";

/** 상단 바 (navigation/top 56px). 뒤로 가기 링크와 오른쪽 버튼 자리 */
export function TopBar({ back, title, right }: { back?: { href: string; label: string }; title?: string; right?: ReactNode }) {
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-2 bg-paper/95 px-2 backdrop-blur">
      {back ? (
        <Link href={back.href} className="flex h-12 items-center gap-0.5 rounded-md pr-3 pl-1 t-label-lg active:bg-neutral-200">
          <ChevronLeft aria-hidden size={24} />
          {back.label}
        </Link>
      ) : (
        <span className="px-3 t-heading-xs">{title}</span>
      )}
      <div className="flex items-center">{right}</div>
    </header>
  );
}
