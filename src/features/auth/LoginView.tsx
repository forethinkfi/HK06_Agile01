"use client";

import { useRouter } from "next/navigation";
import { Mail, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui";
import { signIn, type Provider } from "@/store/session";
import { afterLoginPath } from "@/components/ui/FlowLogin";

/** 로그인 화면 (보관함·내 설정의 '로그인하기'). 버튼은 목업. 관심 산업이 없으면 20 관심 산업 설정, 있으면 산업 흐름으로 */
export function LoginView() {
  const router = useRouter();

  function login(provider: Provider) {
    signIn(provider);
    router.push(afterLoginPath("/timeline"));
  }

  return (
    <main className="flex flex-1 flex-col px-5 pt-24 pb-8">
      <div className="flex flex-1 flex-col items-center text-center">
        <div
          aria-hidden
          className="mb-6 flex size-24 items-center justify-center rounded-xl bg-inverse t-heading-md text-highlight"
        >
          T
        </div>
        <h1 className="t-heading-md">TRANDIG</h1>
        <p className="mt-2 t-body-md text-ink-2">산업의 변화를 기사와 함께 살펴보세요</p>
      </div>

      <div className="flex flex-col gap-2">
        <Button variant="highlight" onClick={() => login("kakao")}>
          <MessageCircle aria-hidden size={20} />
          카카오로 시작하기
        </Button>
        <Button variant="secondary" onClick={() => login("google")}>
          <span aria-hidden className="t-label-lg">G</span>
          Google로 시작하기
        </Button>
        <Button variant="secondary" onClick={() => login("email")}>
          <Mail aria-hidden size={20} />
          이메일로 시작하기
        </Button>
        <p className="mt-2 text-center t-caption text-ink-3">
          로그인하면 구독과 알림 설정, 보관함을 저장해요.
          <br />
          지금은 시연용이라 실제 계정 인증은 하지 않아요.
        </p>
      </div>
    </main>
  );
}
