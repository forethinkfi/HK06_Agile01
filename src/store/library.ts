"use client";

import { readJSON, useStored, writeJSON } from "./storage";

/**
 * 스크랩·보관함 (PRD FR-12).
 * PRD 는 계정 저장이지만 MVP 는 목업 로그인이라 이 기기(localStorage)에 저장한다.
 * 화면은 아래 함수만 쓰므로, 나중에 Supabase 로그인으로 바꿀 때 이 파일만 바꾸면 된다.
 */

export type ScrapKind = "event" | "summary" | "step" | "article";

export const SCRAP_KIND_TEXT: Record<ScrapKind, string> = {
  event: "사건",
  summary: "사건 요약",
  step: "타임라인 단계",
  article: "기사",
};

/** 담은 그 시점의 내용 그대로 저장한다. 요약이 나중에 바뀌어도 이 값은 바뀌지 않는다. */
export interface ScrapContent {
  kind: ScrapKind;
  /** 같은 대상을 두 번 담지 않기 위한 키 (예: event:e2601, summary:e2601:change) */
  key: string;
  title: string;
  body: string | null;
  /** 매체·날짜·월 같은 보조 정보 */
  meta: string | null;
  /** 현재 사건 화면으로 가는 링크 */
  eventId: string | null;
  articleId: string | null;
  url: string | null;
  basisDate: string | null;
  aiSummary: boolean;
  /** 근거 번호 */
  sources: number[];
}

export interface Scrap extends ScrapContent {
  id: string;
  savedAt: string;
  folderId: string | null;
  memo: string;
}

export interface Folder {
  id: string;
  name: string;
  createdAt: string;
}

export interface Library {
  scraps: Scrap[];
  folders: Folder[];
}

const KEY = "trandig.library";
const EMPTY: Library = { scraps: [], folders: [] };
const KINDS: ScrapKind[] = ["event", "summary", "step", "article"];

const str = (v: unknown) => (typeof v === "string" ? v : null);

function validate(v: unknown): Library | null {
  if (!v || typeof v !== "object") return null;
  const l = v as Record<string, unknown>;
  const folders = Array.isArray(l.folders)
    ? l.folders.flatMap((f): Folder[] =>
        f && typeof f === "object" && str(f.id) && str(f.name)
          ? [{ id: f.id, name: f.name, createdAt: str(f.createdAt) ?? "" }]
          : [],
      )
    : [];
  const folderIds = new Set(folders.map((f) => f.id));
  const scraps = Array.isArray(l.scraps)
    ? l.scraps.flatMap((s): Scrap[] => {
        if (!s || typeof s !== "object" || !str(s.id) || !str(s.key) || !str(s.title)) return [];
        if (!KINDS.includes(s.kind)) return [];
        return [
          {
            id: s.id,
            key: s.key,
            kind: s.kind,
            title: s.title,
            body: str(s.body),
            meta: str(s.meta),
            eventId: str(s.eventId),
            articleId: str(s.articleId),
            url: str(s.url),
            basisDate: str(s.basisDate),
            aiSummary: s.aiSummary === true,
            sources: Array.isArray(s.sources) ? s.sources.filter((n: unknown) => typeof n === "number") : [],
            savedAt: str(s.savedAt) ?? "",
            folderId: str(s.folderId) && folderIds.has(s.folderId) ? s.folderId : null,
            memo: str(s.memo) ?? "",
          },
        ];
      })
    : [];
  return { scraps, folders };
}

export function readLibrary(): Library {
  return readJSON("local", KEY, validate, EMPTY);
}

function save(lib: Library) {
  writeJSON("local", KEY, lib);
}

function newId(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export function isScrapped(key: string) {
  return readLibrary().scraps.some((s) => s.key === key);
}

/** 담기. 이미 담았으면 빼기. 담았으면 true */
export function toggleScrap(content: ScrapContent): boolean {
  const lib = readLibrary();
  if (lib.scraps.some((s) => s.key === content.key)) {
    save({ ...lib, scraps: lib.scraps.filter((s) => s.key !== content.key) });
    return false;
  }
  const scrap: Scrap = { ...content, id: newId("s"), savedAt: new Date().toISOString(), folderId: null, memo: "" };
  save({ ...lib, scraps: [scrap, ...lib.scraps] });
  return true;
}

export function removeScrap(id: string) {
  const lib = readLibrary();
  save({ ...lib, scraps: lib.scraps.filter((s) => s.id !== id) });
}

export function setMemo(id: string, memo: string) {
  const lib = readLibrary();
  save({ ...lib, scraps: lib.scraps.map((s) => (s.id === id ? { ...s, memo: memo.slice(0, 1000) } : s)) });
}

export function moveScrap(id: string, folderId: string | null) {
  const lib = readLibrary();
  save({ ...lib, scraps: lib.scraps.map((s) => (s.id === id ? { ...s, folderId } : s)) });
}

export function createFolder(name: string): Folder | null {
  const trimmed = name.trim().slice(0, 30);
  if (!trimmed) return null;
  const lib = readLibrary();
  const folder: Folder = { id: newId("f"), name: trimmed, createdAt: new Date().toISOString() };
  save({ ...lib, folders: [...lib.folders, folder] });
  return folder;
}

export function renameFolder(id: string, name: string) {
  const trimmed = name.trim().slice(0, 30);
  if (!trimmed) return;
  const lib = readLibrary();
  save({ ...lib, folders: lib.folders.map((f) => (f.id === id ? { ...f, name: trimmed } : f)) });
}

/**
 * 폴더 삭제. 안의 스크랩을 어떻게 할지 사용자가 고른다 (FR-12 수용 기준).
 * keep: 스크랩은 폴더 밖으로 꺼내 남긴다 / delete: 스크랩도 함께 지운다
 */
export function deleteFolder(id: string, scraps: "keep" | "delete") {
  const lib = readLibrary();
  save({
    folders: lib.folders.filter((f) => f.id !== id),
    scraps:
      scraps === "delete"
        ? lib.scraps.filter((s) => s.folderId !== id)
        : lib.scraps.map((s) => (s.folderId === id ? { ...s, folderId: null } : s)),
  });
}

export function useLibrary() {
  return useStored(readLibrary);
}
