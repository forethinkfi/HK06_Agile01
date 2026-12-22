"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { openFlowLogin } from "@/components/ui/FlowLogin";
import { useSession } from "@/store/session";

/** 산업 흐름·관심 산업 설정으로 가는 링크. 로그인하지 않았으면 이동하지 않고 02 로그인 안내를 띄운다 */
export function FlowEntryLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  const session = useSession();
  return (
    <Link
      href={href}
      className={className}
      onClick={(e) => {
        if (session?.mode !== "member") {
          e.preventDefault();
          openFlowLogin(href);
        }
      }}
    >
      {children}
    </Link>
  );
}
