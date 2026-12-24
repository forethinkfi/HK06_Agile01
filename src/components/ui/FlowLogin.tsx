"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { signIn, useSession, type Provider } from "@/store/session";
import { readPrefs } from "@/store/prefs";
import { onboardingHref } from "@/lib/home";

const EVENT = "trandig:flow-login";

/** 로그인 안내 문구와 로그인 후 할 일 */
interface LoginRequest {
  /** 로그인 후 갈 주소. onLogin 이 있으면 이동하지 않고 지금 화면에 머문다 */
  next: string;
  title: string;
  description: string;
  onLogin?: () => void;
}

/** 로그인하지 않은 사용자가 산업 흐름으로 가려 할 때 02 로그인 안내를 연다. next: 로그인 후 갈 주소 */
export function openFlowLogin(next = "/timeline") {
  openLogin({ next, title: "월별 뉴스와 흐름을 보려면 로그인하세요", description: "로그인 후 선택한 산업으로 이어져요." });
}

/** 18-A 비로그인 스크랩: 로그인하면 이 화면에 머문 채 바로 저장한다(onSave) */
export function openScrapLogin(onSave: () => void) {
  openLogin({
    next: "",
    title: "이 기사를 저장하려면 로그인하세요",
    description: "로그인하면 이 기사가 바로 저장돼요.",
    onLogin: onSave,
  });
}

function openLogin(req: LoginRequest) {
  window.dispatchEvent(new CustomEvent<LoginRequest>(EVENT, { detail: req }));
}

/** 로그인 후 갈 곳: 관심 산업이 없으면 20 관심 산업 설정(최초 저장 → 08), 있으면 원래 가려던 산업 흐름(03) */
export function afterLoginPath(next: string) {
  return readPrefs().subscriptions.length === 0 ? onboardingHref(next) : next;
}

/**
 * 02 로그인 안내 (와이어프레임 v2). 화면 위에 회색 막(38%)과 가운데 흰 카드(반경 18).
 * 버튼은 목업: 누르면 로그인한 것으로 본다. '취소하고 계속 읽기'는 보던 화면(01)에 머문다.
 * 레이아웃에 하나만 둔다.
 */
export function FlowLoginHost() {
  const ref = useRef<HTMLDialogElement>(null);
  const [next, setNext] = useState<LoginRequest | null>(null);
  const router = useRouter();

  useEffect(() => {
    const show = (e: Event) => setNext((e as CustomEvent<LoginRequest>).detail);
    window.addEventListener(EVENT, show);
    return () => window.removeEventListener(EVENT, show);
  }, []);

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
    if (next && !d.open) d.showModal();
    if (!next && d.open) d.close();
  }, [next]);

  function login(provider: Provider) {
    const req = next;
    signIn(provider);
    setNext(null);
    if (req?.onLogin) req.onLogin();
    else router.push(afterLoginPath(req?.next || "/timeline"));
  }

  return (
    <dialog
      ref={ref}
      onClose={() => {
        if (skipClose.current) {
          skipClose.current = false;
          return;
        }
        setNext(null);
      }}
      onClick={(e) => {
        if (e.target === ref.current) setNext(null);
      }}
      aria-labelledby="flow-login-title"
      className="sheet-slide mx-auto mt-auto mb-0 w-full max-w-[393px] rounded-t-xl bg-card p-0 text-ink backdrop:bg-scrim"
    >
      {/* v1.15 하단 시트: 흰 표면, 좌우 20·상하 24, 설명 슬롯과 버튼 슬롯 */}
      <div className="flex flex-col px-5 pt-6 pb-[calc(24px+env(safe-area-inset-bottom))]">
        {/* Figma 02 로그인 안내: 제목 위 가운데 trendig 로고 (스플래시와 같은 그림 945×476) */}
        <Image src="/splash-logo.webp" alt="trendig" width={200} height={101} priority className="mb-6 self-center" />
        <h2 id="flow-login-title" className="t-lead">
          {next?.title}
        </h2>
        <p className="mt-3 t-body-sm text-ink-2">{next?.description}</p>
        <div className="mt-8 flex flex-col gap-3">
          <LoginButton onClick={() => login("kakao")}>
            카카오로 시작하기
          </LoginButton>
          <LoginButton onClick={() => login("google")}>Google로 시작하기</LoginButton>
          <LoginButton onClick={() => login("email")}>이메일로 시작하기</LoginButton>
        </div>
        <button
          type="button"
          onClick={() => setNext(null)}
          className="touch-48 mt-4 self-center t-label-md text-ink-3 active:text-ink"
        >
          취소하고 계속 읽기
        </button>
      </div>
    </dialog>
  );
}

/** Figma 02: 평소엔 흰 바탕·차콜 테두리. 누르는 동안만 차콜 바탕·흰 글자 */
function LoginButton({ onClick, children }: { onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="h-[52px] w-full rounded-md border-[1.5px] border-ink bg-card px-4 t-label-lg text-ink active:bg-action active:text-white"
    >
      {children}
    </button>
  );
}

/**
 * 산업 흐름 화면은 로그인한 사람만 본다. 아니면 01 전체 기사로 돌려보내고 02 로그인 안내를 띄운다.
 * 돌려주는 값: 화면을 그려도 되는지 (세션을 읽기 전·비회원이면 false)
 */
export function useMemberOnly(next: string): boolean {
  const session = useSession();
  const router = useRouter();
  const member = session?.mode === "member";
  useEffect(() => {
    if (session === undefined || member) return;
    router.replace("/articles");
    openFlowLogin(next);
  }, [session, member, router, next]);
  return member;
}

/** 회원일 때만 children 을 그린다 (서버 화면을 감싸는 용도). 아니면 01 + 02 로그인 안내 */
export function MemberOnly({ next, children }: { next: string; children: ReactNode }) {
  return useMemberOnly(next) ? <>{children}</> : null;
}

/** 회원일 때만 children 을 그린다. 돌려보내기는 하지 않는다 (같은 화면의 다른 부분이 이미 useMemberOnly 를 쓸 때. 예: 화면 조회 측정) */
export function IfMember({ children }: { children: ReactNode }) {
  return useSession()?.mode === "member" ? <>{children}</> : null;
}
