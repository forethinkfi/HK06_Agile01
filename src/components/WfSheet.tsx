"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { darkButtonClass } from "@/components/wf";

/**
 * 아래에서 올라오는 시트 (와이어프레임 v2 07-B·09 모양): 검정 48% 막, 흰 시트(위 모서리 24, 손잡이 44×4),
 * 제목 + ×, 맨 아래 검은 닫기 버튼. 네이티브 <dialog> 로 포커스 가두기·Esc 닫기.
 */
export function WfSheet({
  open,
  onClose,
  title,
  closeText,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  closeText: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  // 화면을 떠날 때(링크로 이동 등) 열린 채 사라지면 보이지 않는 모달이 남아 화면을 막는다. 떠나기 전에 닫는다
  // 정리 때 닫은 것은 사용자가 닫은 게 아니다 (개발 모드 이중 실행·화면 숨김에서 close 이벤트가 늦게 온다)
  const skipClose = useRef(false);
  useEffect(() => {
    const d = ref.current;
    return () => {
      if (d?.open) {
        skipClose.current = true;
        d.close();
      }
    };
  }, []);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={() => {
        if (skipClose.current) {
          skipClose.current = false;
          return;
        }
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      aria-label={title}
      className="mx-auto mt-auto mb-0 max-h-[85dvh] w-full max-w-[393px] rounded-t-[24px] bg-paper p-0 text-ink backdrop:bg-black/48"
    >
      <div className="relative px-5 pt-3 pb-[calc(28px+env(safe-area-inset-bottom))]">
        <span aria-hidden className="mx-auto block h-1 w-11 rounded-[2px] bg-[#bcbcbc]" />
        <div className="mt-4 flex items-center justify-between">
          <h2 className="text-[20px] leading-[29px] font-bold tracking-[-0.02em]">{title}</h2>
          <button type="button" onClick={onClose} aria-label={`${title} 닫기`} className="touch-48 -mr-1 text-[26px] leading-[38px] active:opacity-60">
            ×
          </button>
        </div>
        {children}
        <button type="button" onClick={onClose} className={cn(darkButtonClass, "mt-[30px]")}>
          {closeText}
        </button>
      </div>
    </dialog>
  );
}
