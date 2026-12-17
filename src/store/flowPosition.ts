"use client";

import { readJSON, useStored, writeJSON } from "./storage";

/**
 * 흐름 화면의 위치 기억 (FR-02 수용 기준).
 * 기사·사건을 보고 돌아오면 선택한 사건과 스크롤 위치가 그대로 남아야 한다.
 * 탭을 닫으면 사라지는 sessionStorage 에 둔다.
 */
const KEY = "trandig.flowPosition";

export interface FlowPosition {
  /** 흐름 화면 주소 (산업·기간이 다르면 다른 위치) */
  path: string;
  scrollY: number;
  selectedEventId: string | null;
}

const EMPTY: FlowPosition = { path: "", scrollY: 0, selectedEventId: null };

function validate(v: unknown): FlowPosition | null {
  if (!v || typeof v !== "object") return null;
  const p = v as Record<string, unknown>;
  return {
    path: typeof p.path === "string" ? p.path : "",
    scrollY: typeof p.scrollY === "number" && p.scrollY >= 0 ? p.scrollY : 0,
    selectedEventId: typeof p.selectedEventId === "string" ? p.selectedEventId : null,
  };
}

export function readFlowPosition(): FlowPosition {
  return readJSON("session", KEY, validate, EMPTY);
}

export function saveFlowPosition(pos: FlowPosition) {
  writeJSON("session", KEY, pos);
}

export function useFlowPosition() {
  return useStored(readFlowPosition);
}
