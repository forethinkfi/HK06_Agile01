"use client";

import { readJSON, useStored, writeJSON } from "./storage";
import { prefsArea, readSession } from "./session";
import { currentIndustryId, currentSubscriptions } from "@/lib/industryId";

/**
 * 관심 산업과 알림 켜기 (API 명세 /me/subscriptions 의 필드 이름을 따른다).
 * 로그인이 없으므로 기기에 저장한다.
 */
export interface Subscription {
  industryId: string;
  notifyEnabled: boolean;
}

export interface Prefs {
  subscriptions: Subscription[];
  /** 홈에서 보고 있는 산업. null 이면 전체 산업 */
  currentIndustry: string | null;
}

const KEY = "trandig.prefs";
const EMPTY: Prefs = { subscriptions: [], currentIndustry: null };

function validate(v: unknown): Prefs | null {
  if (!v || typeof v !== "object") return null;
  const p = v as Record<string, unknown>;
  const subs = Array.isArray(p.subscriptions)
    ? p.subscriptions.filter(
        (s): s is Subscription =>
          !!s && typeof s === "object" && typeof s.industryId === "string" && typeof s.notifyEnabled === "boolean",
      )
    : [];
  const current = typeof p.currentIndustry === "string" ? currentIndustryId(p.currentIndustry) : null;
  return { subscriptions: currentSubscriptions(subs), currentIndustry: current };
}

export function readPrefs(): Prefs {
  return readJSON(prefsArea(readSession()), KEY, validate, EMPTY);
}

export function savePrefs(prefs: Prefs) {
  writeJSON(prefsArea(readSession()), KEY, prefs);
}

export function setCurrentIndustry(industryId: string | null) {
  savePrefs({ ...readPrefs(), currentIndustry: industryId });
}

export function usePrefs() {
  return useStored(readPrefs);
}
