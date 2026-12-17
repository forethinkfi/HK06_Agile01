"use client";

import { useEffect, useState } from "react";
import { STORAGE_CONFLICT, STORAGE_FAILED } from "@/store/storage";

/** 브라우저 저장이 실패하면(용량 초과·차단) 변경이 이 탭에만 남는다고 알린다 */
export function StorageWarning() {
  const [notice, setNotice] = useState<null | "failed" | "conflict">(null);
  useEffect(() => {
    const failed = () => setNotice("failed");
    const conflict = () => setNotice("conflict");
    window.addEventListener(STORAGE_FAILED, failed);
    window.addEventListener(STORAGE_CONFLICT, conflict);
    return () => {
      window.removeEventListener(STORAGE_FAILED, failed);
      window.removeEventListener(STORAGE_CONFLICT, conflict);
    };
  }, []);
  if (!notice) return null;
  return (
    <div role="alert" className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-w-[390px] items-start gap-2 bg-inverse px-5 py-3 text-white">
      <p className="flex-1 t-body-sm">
        {notice === "failed"
          ? "이 기기에 저장하지 못했어요. 이 탭을 닫으면 방금 바꾼 내용이 사라질 수 있어요."
          : "다른 탭에서 저장한 내용으로 다시 불러왔어요. 이 탭에서 저장하지 못한 변경은 반영되지 않았어요."}
      </p>
      <button type="button" onClick={() => setNotice(null)} className="touch-48 shrink-0 t-label-md underline">
        닫기
      </button>
    </div>
  );
}
