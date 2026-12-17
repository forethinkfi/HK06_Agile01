"use client";

import { useSyncExternalStore } from "react";

/**
 * 브라우저 저장소 래퍼.
 * - 저장이 막혀 있거나(사생활 보호 모드 등) 값이 깨져 있어도 앱이 멈추지 않게 모든 접근을 try/catch 로 감싼다.
 * - 쓰기가 실패한 키(용량 초과·차단)는 이 탭의 메모리 값을 읽는다. 브라우저 저장소에 남은 옛 값을 읽지 않는다.
 * - 쓰기가 실패하면 STORAGE_FAILED 이벤트로 알려 화면이 "이 기기에 저장하지 못했어요"를 띄울 수 있게 한다.
 * - 같은 탭 안의 변경은 커스텀 이벤트로, 다른 탭의 변경은 storage 이벤트로 알린다.
 */

export type Area = "local" | "session";

const CHANGE_EVENT = "trandig:storage";
export const STORAGE_FAILED = "trandig:storage-failed";

function store(area: Area): Storage | null {
  try {
    return area === "local" ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

/** 쓰기에 실패한 키의 값. 이 탭이 열려 있는 동안만 남는다 */
const memory = new Map<string, string | null>();

function readRaw(area: Area, key: string): string | null {
  const mk = `${area}:${key}`;
  if (memory.has(mk)) return memory.get(mk) ?? null;
  try {
    return store(area)?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

export function writeJSON(area: Area, key: string, value: unknown) {
  const raw = value === null ? null : JSON.stringify(value);
  const mk = `${area}:${key}`;
  let ok = false;
  try {
    const s = store(area);
    if (s) {
      if (raw === null) s.removeItem(key);
      else s.setItem(key, raw);
      ok = true;
    }
  } catch {
    ok = false;
  }
  if (ok) memory.delete(mk);
  else {
    memory.set(mk, raw);
    window.dispatchEvent(new CustomEvent(STORAGE_FAILED, { detail: key }));
  }
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: key }));
}

/**
 * 다른 탭이 같은 키를 저장했을 때.
 * 이 탭에 저장 못 한 값(memory)이 있으면 다른 탭의 저장된 값을 따른다.
 * 오래된 전체 객체를 이 탭이 다시 써서 다른 탭의 변경(폴더·스크랩·메모)을 지우는 일을 막기 위해서다.
 * 이 탭의 저장 못 한 변경은 사라지므로 STORAGE_CONFLICT 로 알린다.
 */
export const STORAGE_CONFLICT = "trandig:storage-conflict";

export function handleExternalChange(area: Area, key: string | null) {
  if (key === null) {
    // clear(): 이 영역의 저장 못 한 값은 모두 버리고, 버린 것이 있으면 알린다
    let dropped = false;
    for (const mk of [...memory.keys()])
      if (mk.startsWith(`${area}:`)) {
        memory.delete(mk);
        dropped = true;
      }
    if (dropped) window.dispatchEvent(new CustomEvent(STORAGE_CONFLICT, { detail: null }));
    return;
  }
  const mk = `${area}:${key}`;
  if (memory.has(mk)) {
    memory.delete(mk);
    window.dispatchEvent(new CustomEvent(STORAGE_CONFLICT, { detail: key }));
  }
}

let externalListening = false;
function listenExternal() {
  if (externalListening) return;
  externalListening = true;
  window.addEventListener("storage", (e: Event) => {
    const se = e as StorageEvent;
    const area: Area | null =
      se.storageArea === store("local") ? "local" : se.storageArea === store("session") ? "session" : null;
    if (area) handleExternalChange(area, se.key ?? null);
  });
}

function subscribe(callback: () => void) {
  listenExternal();
  window.addEventListener(CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

/** raw 문자열 → 검증된 값. 같은 raw 면 같은 객체를 돌려줘야 useSyncExternalStore 가 반복 렌더링하지 않는다 */
const parsedCache = new Map<string, { raw: string | null; value: unknown }>();

export function readJSON<T>(area: Area, key: string, validate: (v: unknown) => T | null, fallback: T): T {
  const raw = readRaw(area, key);
  const ck = `${area}:${key}`;
  const hit = parsedCache.get(ck);
  if (hit && hit.raw === raw) return hit.value as T;
  let value: T = fallback;
  if (raw) {
    try {
      value = validate(JSON.parse(raw)) ?? fallback;
    } catch {
      value = fallback; // 깨진 값은 기본값으로
    }
  }
  parsedCache.set(ck, { raw, value });
  return value;
}

/** 저장소 값을 구독한다. 서버 렌더링과 첫 렌더링에서는 undefined (아직 모름) */
export function useStored<T>(read: () => T): T | undefined {
  return useSyncExternalStore(subscribe, read, () => undefined);
}
