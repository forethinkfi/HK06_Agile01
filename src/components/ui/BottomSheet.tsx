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
        // 부모가 이미 닫은 시트의 늦은 close 이벤트가, 이어서 연 다른 시트까지 닫지 않게 한다 (폴더 관리 → 삭제)
        if (open) onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose(); // 바깥(배경) 누르면 닫기
      }}
      aria-label={title}
      className="sheet-slide mx-auto mt-auto mb-0 w-full max-w-[393px] rounded-t-xl bg-card p-0 text-ink backdrop:bg-scrim"
    >
      <div className="px-5 pt-6 pb-[calc(24px+env(safe-area-inset-bottom))]">
        <h2 className="mb-4 t-lead">{title}</h2>
        {children}
      </div>
    </dialog>
  );
}
