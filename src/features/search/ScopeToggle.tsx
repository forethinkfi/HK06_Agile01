"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Toggle } from "@/components/ui";

/** '전체 산업' 보기 켜기 (FR-10). 기본은 선택한 산업 안에서만 찾는다 */
export function ScopeToggle({ all, industryName }: { all: boolean; industryName: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  return (
    <div className="flex h-[52px] items-center justify-between rounded-md border border-line bg-surface pr-1 pl-4">
      <span className="t-label-md">
        전체 산업에서 찾기
        <span className="ml-1 t-caption text-ink-3">{all ? "모든 산업" : `${industryName}만`}</span>
      </span>
      <Toggle
        label="전체 산업에서 찾기"
        checked={all}
        onChange={(next) => {
          const p = new URLSearchParams(params.toString());
          if (next) p.set("scope", "all");
          else p.delete("scope");
          router.replace(`${pathname}?${p.toString()}`);
        }}
      />
    </div>
  );
}
