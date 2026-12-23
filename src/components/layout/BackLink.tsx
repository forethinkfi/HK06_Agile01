"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { readFlowPosition } from "@/store/flowPosition";

/**
 * 뒤로 가기. 브라우저 history(router.back)는 쓰지 않는다.
 * 이전 항목이 앱 밖(다른 사이트)일 수 있어 안전하게 판단할 수 없기 때문이다.
 * 대신 항상 앱 안의 정해진 화면(href)으로 간다.
 * toFlow 면 마지막으로 본 흐름 화면(기간 포함)으로 가고, 그 화면이 스크롤·선택 사건을 되살린다.
 */
export function BackLink({ href, label, toFlow = false }: { href: string; label: string; toFlow?: boolean }) {
  const router = useRouter();
  return (
    <Link
      href={href}
      onClick={(e) => {
        if (!toFlow) return;
        const saved = readFlowPosition().path;
        if (saved.startsWith("/timeline") && saved !== href) {
          e.preventDefault();
          router.push(saved);
        }
      }}
      className="touch-48 flex min-w-0 items-center gap-3 t-screen active:text-action-pressed"
    >
      <ChevronLeft aria-hidden size={24} strokeWidth={2} className="shrink-0" />
      <span className="truncate">{label}</span>
    </Link>
  );
}
