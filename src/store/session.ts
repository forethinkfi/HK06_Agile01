"use client";

import { readJSON, useStored, writeJSON, type Area } from "./storage";

/**
 * 로그인 상태 (목업).
 * 카카오·Google·이메일 버튼은 실제 인증 없이 "로그인한 사용자"로 표시만 한다.
 * 로그인 상태 자체는 탭을 닫으면 사라지는 sessionStorage 에 둔다.
 * 그래서 앱을 새로 열면 항상 01 로그인 → 02 관심 설정 순서로 시작한다 (사용자 테스트마다 같은 출발점).
 * 회원의 관심 산업·보관함은 localStorage 에 남아, 다시 로그인하면 이어서 보인다.
 * 둘러보기 사용자의 설정은 sessionStorage 에만 둔다 (PRD: 둘러보기는 저장하지 않음).
 */

export type Provider = "kakao" | "google" | "email";

export type Session = { mode: "member"; provider: Provider } | { mode: "guest" };

const KEY = "trandig.session";

function validate(v: unknown): Session | null {
  if (!v || typeof v !== "object") return null;
  const s = v as Record<string, unknown>;
  if (s.mode === "guest") return { mode: "guest" };
  if (s.mode === "member" && (s.provider === "kakao" || s.provider === "google" || s.provider === "email"))
    return { mode: "member", provider: s.provider };
  return null;
}

export function readSession(): Session | null {
  return readJSON("session", KEY, validate, null);
}

export function signIn(provider: Provider) {
  writeJSON("local", KEY, null); // 이전 버전이 local 에 남긴 로그인 상태 정리
  writeJSON("session", KEY, { mode: "member", provider });
}

export function browseAsGuest() {
  writeJSON("local", KEY, null);
  writeJSON("session", KEY, { mode: "guest" });
}

export function signOut() {
  writeJSON("local", KEY, null);
  writeJSON("session", KEY, null);
}

/** 설정을 어느 저장소에 둘지 */
export function prefsArea(session: Session | null): Area {
  return session?.mode === "member" ? "local" : "session";
}

/** undefined = 아직 모름(첫 렌더링), null = 로그인·둘러보기 전 */
export function useSession() {
  return useStored(readSession);
}
