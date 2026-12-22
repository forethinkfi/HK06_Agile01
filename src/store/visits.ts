"use client";

import { readJSON, writeJSON } from "./storage";
import { prefsArea, readSession } from "./session";
import type { VisitRecord } from "@/lib/home";

/** 산업별 홈 방문 기록 (놓친 소식의 기준일). 관심 산업처럼 회원은 기기에, 둘러보기는 탭에 둔다 */
const KEY = "trandig.visits";

type Visits = Record<string, VisitRecord>;

const isDay = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);

function validate(v: unknown): Visits | null {
  if (!v || typeof v !== "object") return null;
  const out: Visits = {};
  for (const [k, r] of Object.entries(v as Record<string, unknown>)) {
    if (!r || typeof r !== "object") continue;
    const { last, prev } = r as Record<string, unknown>;
    if (isDay(last)) out[k] = { last, prev: isDay(prev) ? prev : null };
  }
  return out;
}

export function readVisit(industryId: string): VisitRecord | null {
  return readJSON(prefsArea(readSession()), KEY, validate, {})[industryId] ?? null;
}

export function saveVisit(industryId: string, record: VisitRecord) {
  const area = prefsArea(readSession());
  writeJSON(area, KEY, { ...readJSON(area, KEY, validate, {}), [industryId]: record });
}

/** 기기의 오늘 날짜 YYYY-MM-DD (한국 사용자 기준, 기기 시간대) */
export function localToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
