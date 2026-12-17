"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * 바텀시트 (radius/xl 16px). 네이티브 <dialog> 로 포커스 가두기·Esc 닫기를 브라우저에 맡긴다.
 * window.alert/confirm 은 쓰지 않는다.
 */
export function BottomSheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose(); // 바깥(배경) 누르면 닫기
      }}
      aria-label={title}
      className="mx-auto mt-auto mb-0 w-full max-w-[390px] rounded-t-xl bg-surface p-0 text-ink backdrop:bg-black/40"
    >
      <div className="px-5 pt-5 pb-8">
        <h2 className="mb-4 t-heading-xs">{title}</h2>
        {children}
      </div>
    </dialog>
  );
}
