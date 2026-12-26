"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { signIn, useSession, type Provider } from "@/store/session";
import { onboardingHref } from "@/lib/home";

const EVENT = "trandig:flow-login";

/** 로그인 안내 문구와 로그인 후 할 일 */
interface LoginRequest {
  /** 로그인 후 갈 주소. onLogin 이 있으면 이동하지 않고 지금 화면에 머문다 */
  next: string;
  title: string;
  /** 화면에는 보이지 않고 스크린 리더가 읽는 보조 설명 (Figma 02·18-A 시트에는 설명 줄이 없다) */
  description: string;
  onLogin?: () => void;
  /** Figma 18-A: 설명과 버튼 사이 16 (02 는 64) */
  compact?: boolean;
}

/** 로그인하지 않은 사용자가 산업 흐름으로 가려 할 때 02 로그인 안내를 연다. next: 로그인 후 갈 주소 */
export function openFlowLogin(next = "/timeline") {
  openLogin({ next, title: "산업 흐름을 보려면 로그인하세요", description: "로그인 후 선택한 산업으로 이어져요." });
}

/** 18-A 비로그인 스크랩: 로그인하면 이 화면에 머문 채 바로 저장한다(onSave) */
export function openScrapLogin(onSave: () => void) {
  openLogin({
    next: "",
    title: "이 기사를 저장하려면 로그인하세요",
    description: "로그인하면 이 기사가 바로 저장돼요.",
    onLogin: onSave,
    compact: true,
  });
}

function openLogin(req: LoginRequest) {
  window.dispatchEvent(new CustomEvent<LoginRequest>(EVENT, { detail: req }));
}

/**
 * 로그인 후 갈 곳: 늘 20 관심 산업 설정 (오너 요청 2026-12-24: 로그인하면 이 화면이 먼저 떠야 한다).
 * 전에 고른 관심 산업은 기기에 남아 있어 미리 골라진 채로 보인다. '저장하고 산업흐름 보기' → 산업흐름.
 * from=flow: 하단바는 '산업흐름'을 켠다 (BottomTabBar activeTab).
 */
export function afterLoginPath(next: string) {
  const href = onboardingHref(next);
  return `${href}${href.includes("?") ? "&" : "?"}from=flow`;
}

/**
 * 02 로그인 안내 · 18-A 비로그인 스크랩 (Figma 2063:6293 · 2063:10502 SHEET_Bottom).
 * 화면 위에 차콜 38% 딤, 아래에서 올라오는 흰 시트(위 모서리 8, 안쪽 20). 로고 + 제목(heading/small 20) → 버튼 4개(간격 12).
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
      aria-describedby="flow-login-desc"
      className="sheet-slide mx-auto mt-auto mb-0 w-full max-w-[393px] rounded-t-md bg-card p-0 text-ink backdrop:bg-scrim"
    >
      <div
        className={`flex flex-col px-5 pt-5 pb-[calc(20px+env(safe-area-inset-bottom))] ${next?.compact ? "gap-4" : "gap-8"}`}
      >
        {/* Figma 2199:30294 02: 위 20 → 로고(높이 118) 바로 아래 제목 32 → 32 → 버튼 4줄(52, 사이 12), 가운데 정렬 */}
        <div className="flex flex-col items-center">
          {/* 제목 위 가운데 trendig 로고 (스플래시와 같은 그림 945×476) */}
          <Image src="/splash-logo.webp" alt="trendig" width={234} height={118} priority />
          <h2 id="flow-login-title" className="text-center t-heading-sm text-ink">
            {next?.title}
          </h2>
          <p id="flow-login-desc" className="sr-only">
            {next?.description}
          </p>
        </div>
        <div className="flex flex-col gap-3">
          <LoginButton tone="kakao" onClick={() => login("kakao")}>
            카카오로 시작하기
          </LoginButton>
          <LoginButton tone="outline" onClick={() => login("google")}>
            Google로 시작하기
          </LoginButton>
          <LoginButton tone="gray" onClick={() => login("email")}>
            이메일로 시작하기
          </LoginButton>
          <button
            type="button"
            onClick={() => setNext(null)}
            className="flex h-[52px] w-full items-center justify-center rounded-md px-4 t-label-md text-ink-3 active:text-ink"
          >
            취소하고 계속 읽기
          </button>
        </div>
      </div>
    </dialog>
  );
}

/**
 * v1.22 02 로그인 버튼 (BTN): 카카오 = 형광 노랑 바탕 + 오른쪽 번개(Lucide zap) 아이콘,
 * Google = 흰 바탕·차콜 2px 테두리(Outline), 이메일 = 종이색 바탕(Gray). 모두 52px·모서리 8·label/large
 */
function LoginButton({ tone, onClick, children }: { tone: "kakao" | "outline" | "gray"; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex h-[52px] w-full items-center justify-center gap-2 rounded-md px-4 t-label-lg text-ink",
        tone === "kakao" && "bg-highlight active:brightness-95",
        tone === "outline" && "border border-ink bg-card active:bg-action active:text-white",
        tone === "gray" && "bg-paper shadow-default active:bg-surface",
      )}
    >
      {children}
      {tone === "kakao" && <Zap aria-hidden size={24} strokeWidth={2} />}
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
