"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BottomSheet } from "./BottomSheet";
import { Button } from "./index";

const EVENT = "trandig:login-prompt";

/** 로그인하지 않은 상태에서 로그인이 필요한 기능을 누르면 부른다 (예: 주소로 바로 들어온 경우) */
export function openLoginPrompt() {
  window.dispatchEvent(new Event(EVENT));
}

/** 로그인 안내 바텀시트. 레이아웃에 하나만 둔다 */
export function LoginPromptHost() {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(EVENT, show);
    return () => window.removeEventListener(EVENT, show);
  }, []);

  return (
    <BottomSheet open={open} onClose={() => setOpen(false)} title="로그인하면 보관함에 모을 수 있어요">
      <p className="mb-5 t-body-sm text-ink-2">스크랩은 계정의 보관함에 저장돼요.</p>
      <div className="flex flex-col gap-2">
        <Button
          onClick={() => {
            setOpen(false);
            router.push("/login");
          }}
        >
          로그인하기
        </Button>
        <Button variant="ghost" size="md" onClick={() => setOpen(false)}>
          닫기
        </Button>
      </div>
    </BottomSheet>
  );
}
