"use client";

import { useRouter } from "next/navigation";
import { Mail, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui";
import { browseAsGuest, signIn, type Provider } from "@/store/session";

/** 01 로그인. 버튼은 목업: 누르면 로그인한 것으로 보고 관심 설정으로 간다 */
export function LoginView() {
  const router = useRouter();

  function login(provider: Provider) {
    signIn(provider);
    router.push("/onboarding");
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
        <Button onClick={() => login("kakao")} className="bg-highlight text-ink active:bg-highlight-soft">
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
        <Button
          variant="ghost"
          size="md"
          className="mt-1 w-full"
          onClick={() => {
            browseAsGuest();
            router.push("/onboarding");
          }}
        >
          로그인 없이 둘러보기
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
