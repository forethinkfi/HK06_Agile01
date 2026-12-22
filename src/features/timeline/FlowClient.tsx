"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { readFlowPosition } from "@/store/flowPosition";

function currentPath(pathname: string, search: string) {
  return search ? `${pathname}?${search}` : pathname;
}

/** 사건을 보고 돌아왔을 때 흐름 화면의 스크롤 위치를 되살린다 (고른 달은 주소에 남아 있다) */
export function ScrollRestorer() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  useEffect(() => {
    const pos = readFlowPosition();
    if (pos.path === currentPath(pathname, search) && pos.scrollY > 0) {
      window.scrollTo({ top: pos.scrollY });
    }
  }, [pathname, search]);
  return null;
}
