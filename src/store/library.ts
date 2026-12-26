"use client";

import { readJSON, useStored, writeJSON } from "./storage";
import type { ScrapPart } from "@/lib/articleParts";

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
  /** 기사: 저장 당시의 사실·맥락·영향 (예전 스크랩에는 없다) */
  parts?: ScrapPart[];
}

export interface Scrap extends ScrapContent {
  id: string;
  savedAt: string;
  folderId: string | null;
  memo: string;
}

/** 폴더 종류: 기사 폴더 / 흐름 폴더(사건·요약·단계). 종류 없는 예전 폴더는 담긴 자료로 판단한다 */
export type FolderKind = "article" | "flow";

export interface Folder {
  id: string;
  name: string;
  createdAt: string;
  kind?: FolderKind;
}

/** 스크랩 종류 → 들어갈 폴더 종류 */
export function folderKindOf(kind: ScrapKind): FolderKind {
  return kind === "article" ? "article" : "flow";
}

/** 이 폴더가 그 종류 폴더 목록에 보이는지: 종류가 같거나, 종류 없는 예전 폴더면 그 종류 자료가 들었을 때 */
export function folderIsKind(folder: Folder, kind: FolderKind, scraps: Scrap[]): boolean {
  if (folder.kind) return folder.kind === kind;
  return scraps.some((s) => s.folderId === folder.id && folderKindOf(s.kind) === kind);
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
          ? [
              {
                id: f.id,
                name: f.name,
                createdAt: str(f.createdAt) ?? "",
                ...(f.kind === "article" || f.kind === "flow" ? { kind: f.kind as FolderKind } : {}),
              },
            ]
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
            ...(Array.isArray(s.parts)
              ? {
                  parts: s.parts.flatMap((p: unknown): ScrapPart[] => {
                    const o = p as Record<string, unknown> | null;
                    return o && str(o.label) && str(o.text) ? [{ label: o.label as string, text: o.text as string }] : [];
                  }),
                }
              : {}),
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

/** 이 스크랩을 넣을 수 있는 폴더인가: 종류가 맞거나, 종류 없는 예전 폴더 중 비었거나 같은 종류 자료가 든 폴더 */
export function folderAccepts(folder: Folder, fk: FolderKind, scraps: Scrap[]): boolean {
  if (folder.kind) return folder.kind === fk;
  const inside = scraps.filter((s) => s.folderId === folder.id);
  return inside.every((s) => folderKindOf(s.kind) === fk);
}

/** 옮겼으면 true. 종류가 다른 폴더면 옮기지 않고 false */
export function moveScrap(id: string, folderId: string | null): boolean {
  const lib = readLibrary();
  const scrap = lib.scraps.find((s) => s.id === id);
  const folder = folderId ? lib.folders.find((f) => f.id === folderId) : null;
  // 기사는 기사 폴더에만, 사건·요약·단계는 흐름 폴더에만 넣는다
  if (!scrap || (folderId && (!folder || !folderAccepts(folder, folderKindOf(scrap.kind), lib.scraps.filter((s) => s.id !== id))))) return false;
  save({ ...lib, scraps: lib.scraps.map((s) => (s.id === id ? { ...s, folderId } : s)) });
  return true;
}

/** 새 폴더. kind 를 주면 기사 폴더·흐름 폴더로 나뉘어 그 탭에 보인다 */
export function createFolder(name: string, kind?: FolderKind): Folder | null {
  const trimmed = name.trim().slice(0, 30);
  if (!trimmed) return null;
  const lib = readLibrary();
  const folder: Folder = { id: newId("f"), name: trimmed, createdAt: new Date().toISOString(), ...(kind ? { kind } : {}) };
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
