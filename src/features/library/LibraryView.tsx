"use client";

import { useState } from "react";
import Link from "next/link";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { PageLoading } from "@/components/layout/PageLoading";
import { DarkButtonLink, darkButtonClass, grayButtonClass } from "@/components/wf";
import { normalizeQuery } from "@/lib/flow";
import { cn } from "@/lib/utils";
import { useSession } from "@/store/session";
import {
  SCRAP_KIND_TEXT,
  createFolder,
  deleteFolder,
  renameFolder,
  useLibrary,
  type Folder,
  type Scrap,
} from "@/store/library";

/** 저장한 사건이 지금 어떤 상태인지 (내려감·정정 안내용) */
export type EventStates = Record<string, { status: "published" | "withdrawn" | "corrected"; correctionNote: string | null }>;

/** 폴더에 넣지 않은 스크랩이 모이는 곳의 이름 */
export const DEFAULT_FOLDER = "기본 보관함";

/** 보관함 (이동준 MVP '보관함', 원본 22): 저장한 기사·사건·단계를 메모 없이도 다시 찾는다 */
export function LibraryView({ eventStates }: { eventStates: EventStates }) {
  const session = useSession();
  const library = useLibrary();

  if (session === undefined || library === undefined) return <PageLoading />;

  if (session?.mode !== "member") {
    return (
      <>
        <header className="app-header">
          <h1 className="text-[20px] leading-[30px] font-bold tracking-[-0.02em]">보관함</h1>
        </header>
        <main className="flex flex-1 flex-col px-5 pt-8">
          <p className="t-item-md">보관함은 계정에 저장돼요.</p>
          <p className="mt-3 t-text text-ink-2">로그인하면 기사·사건·타임라인 단계를 모으고 메모를 남길 수 있어요.</p>
          <DarkButtonLink href="/login" className="mt-8">
            로그인하기
          </DarkButtonLink>
        </main>
      </>
    );
  }

  return <LibraryBody scraps={library.scraps} folders={library.folders} eventStates={eventStates} />;
}

type FolderFilter = "all" | "none" | string;
type Tab = "all" | "memo";

/** 저장 대상의 날짜 (기사 발행일·단계 시점). 보조 정보에서 MM.DD 를 찾는다 */
function itemDate(s: Scrap): string | null {
  const meta = s.meta ?? "";
  const full = meta.match(/\d{4}\.(\d{2})\.(\d{2})/); // 2026.01.15 → 01.15
  if (full) return `${full[1]}.${full[2]}`;
  const ym = meta.match(/(\d{4})\.(\d{2})(?![.\d])/); // 2025.04 (달까지) → 2025년 4월
  if (ym) return `${ym[1]}년 ${Number(ym[2])}월`;
  const md = meta.match(/(?<![.\d])(\d{2})\.(\d{2})(?![.\d])/); // 01.15
  return md ? `${md[1]}.${md[2]}` : null;
}

function savedDate(s: Scrap) {
  return s.savedAt ? `${s.savedAt.slice(5, 7)}.${s.savedAt.slice(8, 10)}` : "";
}

function LibraryBody({ scraps, folders, eventStates }: { scraps: Scrap[]; folders: Folder[]; eventStates: EventStates }) {
  const [filter, setFilter] = useState<FolderFilter>("all");
  const [tab, setTab] = useState<Tab>("all");
  const [query, setQuery] = useState("");
  const [newestFirst, setNewestFirst] = useState(true);
  const [sheet, setSheet] = useState<null | "create" | "rename" | "delete" | "folders" | "manage">(null);
  const [folderName, setFolderName] = useState("");

  const activeFolder = folders.find((f) => f.id === filter) ?? null;
  const folderLabel = filter === "all" ? "모든 폴더" : filter === "none" ? DEFAULT_FOLDER : (activeFolder?.name ?? "모든 폴더");
  const q = normalizeQuery(query);
  const shown = scraps
    .filter((s) => (filter === "all" ? true : filter === "none" ? s.folderId === null : s.folderId === filter))
    .filter((s) => tab === "all" || s.memo.trim().length > 0)
    .filter((s) => !q || [s.title, s.body, s.meta, s.memo].join(" ").toLowerCase().includes(q))
    .sort((a, b) => (newestFirst ? b.savedAt.localeCompare(a.savedAt) : a.savedAt.localeCompare(b.savedAt)));
  const folderOf = (s: Scrap) => folders.find((f) => f.id === s.folderId)?.name ?? DEFAULT_FOLDER;

  return (
    <>
      <header className="app-header">
        <h1 className="text-[20px] leading-[30px] font-bold tracking-[-0.02em]">보관함</h1>
        <button
          type="button"
          onClick={() => {
            setFolderName("");
            setSheet("create");
          }}
          className="touch-48 t-text font-bold text-ink-2 active:opacity-60"
        >
          ＋ 새 폴더
        </button>
      </header>

      <main className="flex flex-1 flex-col px-5 pt-[22px]">
        <form
          role="search"
          onSubmit={(e) => e.preventDefault()}
          className="flex h-11 items-center gap-2 rounded-md bg-surface pr-3 pl-[13px] focus-within:ring-2 focus-within:ring-ink"
        >
          <label htmlFor="library-q" className="sr-only">
            스크랩과 메모 검색
          </label>
          <input
            id="library-q"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="스크랩과 메모 검색"
            className="h-full min-w-0 flex-1 bg-transparent t-text outline-none focus-visible:outline-none placeholder:text-ink-2"
          />
          <button type="submit" className="shrink-0 t-text font-bold text-ink-2">
            검색
          </button>
        </form>

        <div className="mt-[18px] flex items-center justify-between border-b border-line pb-[18px]">
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => setSheet("folders")}
            className="touch-48 t-item active:opacity-60"
          >
            {folderLabel}
            <span aria-hidden>&nbsp;&nbsp;⌄</span>
          </button>
          <button type="button" onClick={() => setSheet("manage")} className="touch-48 t-small text-ink-2 active:opacity-60">
            폴더 관리
          </button>
        </div>

        <div role="tablist" aria-label="보기" className="grid grid-cols-2 border-b border-line">
          {(
            [
              { id: "all", label: "전체 스크랩" },
              { id: "memo", label: "메모 있는 자료" },
            ] as const
          ).map((t) => {
            const on = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setTab(t.id)}
                className={cn("relative h-[62px] pt-1 text-[15px] leading-[22px] tracking-[-0.02em]", on ? "font-bold" : "text-ink-2")}
              >
                {t.label}
                {on && <span aria-hidden className="absolute inset-x-0 -bottom-px h-[3px] bg-ink" />}
              </button>
            );
          })}
        </div>

        {scraps.length === 0 ? (
          <p className="py-8 t-text text-ink-2">아직 저장한 자료가 없어요. 기사·사건·타임라인 단계의 ‘스크랩’이나 ‘저장’을 눌러 담아 보세요.</p>
        ) : shown.length === 0 ? (
          <p className="py-8 t-text text-ink-2">
            {q ? "결과가 없어요." : tab === "memo" ? "메모를 남긴 자료가 없어요." : "이 폴더에 담은 자료가 없어요."}
          </p>
        ) : (
          <ul>
            {shown.map((s) => {
              const state = s.eventId ? eventStates[s.eventId] : undefined;
              const changed = s.eventId !== null && (state === undefined || state.status !== "published");
              const date = itemDate(s);
              return (
                <li key={s.id} className="border-b border-line">
                  <Link href={`/library/${s.id}`} className="flex w-full flex-col pt-[33px] pb-[19px] text-left active:bg-surface">
                    <span className="flex w-full items-baseline justify-between gap-3">
                      <span className="t-small text-ink-2">
                        {SCRAP_KIND_TEXT[s.kind]}
                        {date && (
                          <>
                            <span aria-hidden>&nbsp;&nbsp;&nbsp;·&nbsp;&nbsp;&nbsp;</span>
                            {date}
                          </>
                        )}
                        {changed && <span className="ml-2 font-bold text-ink">· 바뀜</span>}
                      </span>
                      <span className="shrink-0 t-tiny text-ink-2">{savedDate(s)} 저장</span>
                    </span>
                    <span className="mt-2 text-[16px] leading-6 font-bold tracking-[-0.02em]">
                      {s.title}
                      <span aria-hidden>&nbsp;&nbsp;›</span>
                    </span>
                    <span className="mt-[7px] line-clamp-1 text-[14px] leading-[21px] tracking-[-0.02em]">
                      {folderOf(s)}
                      <span aria-hidden>&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;</span>
                      {s.memo.trim() || "메모 없음"}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

        <div className="flex items-center justify-between pt-[52px] pb-6">
          <button type="button" onClick={() => setNewestFirst((v) => !v)} className="touch-48 t-text font-bold active:opacity-60">
            {newestFirst ? "최근 저장순" : "오래된 저장순"}
          </button>
          <button
            type="button"
            onClick={() => setSheet(activeFolder ? "delete" : "manage")}
            className="touch-48 t-small font-bold text-ink-2 active:opacity-60"
          >
            폴더 삭제 <span aria-hidden>&nbsp;›</span>
          </button>
        </div>
      </main>

      {/* 폴더 고르기 */}
      <BottomSheet open={sheet === "folders"} onClose={() => setSheet(null)} title="폴더 고르기">
        <ul className="flex flex-col">
          {[
            { id: "all", name: "모든 폴더", count: scraps.length },
            { id: "none", name: DEFAULT_FOLDER, count: scraps.filter((s) => s.folderId === null).length },
            ...folders.map((f) => ({ id: f.id, name: f.name, count: scraps.filter((s) => s.folderId === f.id).length })),
          ].map((o) => (
            <li key={o.id}>
              <button
                type="button"
                aria-current={filter === o.id}
                onClick={() => {
                  setFilter(o.id);
                  setSheet(null);
                }}
                className={cn("flex h-12 w-full items-center justify-between rounded-md px-3 t-text", filter === o.id && "bg-surface font-bold")}
              >
                <span>
                  {filter === o.id && <span aria-hidden>✓ </span>}
                  {o.name}
                </span>
                <span className="t-small text-ink-2">{o.count}</span>
              </button>
            </li>
          ))}
        </ul>
      </BottomSheet>

      {/* 폴더 관리: 이름 바꾸기·삭제할 폴더 고르기 */}
      <BottomSheet open={sheet === "manage"} onClose={() => setSheet(null)} title="폴더 관리">
        {folders.length === 0 ? (
          <p className="t-text text-ink-2">만든 폴더가 없어요. ‘＋ 새 폴더’로 만들 수 있어요.</p>
        ) : (
          <ul className="flex flex-col">
            {folders.map((f) => (
              <li key={f.id} className="flex items-center justify-between gap-2 border-b border-line py-1">
                <span className="min-w-0 flex-1 truncate t-text font-bold">{f.name}</span>
                <button
                  type="button"
                  onClick={() => {
                    setFilter(f.id);
                    setFolderName(f.name);
                    setSheet("rename");
                  }}
                  className="touch-48 h-11 px-2 t-small font-bold text-ink-2"
                >
                  이름 바꾸기
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFilter(f.id);
                    setSheet("delete");
                  }}
                  className="touch-48 h-11 px-2 t-small font-bold text-ink-2"
                >
                  삭제
                </button>
              </li>
            ))}
          </ul>
        )}
      </BottomSheet>

      <BottomSheet
        open={sheet === "create" || sheet === "rename"}
        onClose={() => setSheet(null)}
        title={sheet === "rename" ? "폴더 이름 바꾸기" : "새 폴더"}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (sheet === "rename" && activeFolder) renameFolder(activeFolder.id, folderName);
            else {
              const f = createFolder(folderName);
              if (f) setFilter(f.id);
            }
            setSheet(null);
          }}
          className="flex flex-col gap-3"
        >
          <label className="t-small font-bold text-ink-2" htmlFor="folder-name">
            폴더 이름 (30자까지)
          </label>
          <input
            id="folder-name"
            value={folderName}
            maxLength={30}
            onChange={(e) => setFolderName(e.target.value)}
            placeholder="예: 자율주행 PM 면접"
            className="h-12 rounded-[9px] bg-surface px-4 t-text outline-none focus-visible:ring-2 focus-visible:ring-ink"
          />
          <button type="submit" disabled={!folderName.trim()} className={cn(darkButtonClass, "disabled:opacity-40")}>
            저장
          </button>
        </form>
      </BottomSheet>

      {/* 원본 24 폴더 삭제 확인 */}
      <BottomSheet open={sheet === "delete"} onClose={() => setSheet(null)} title="폴더 안의 자료는 어떻게 할까요?">
        <p className="mb-5 t-small text-ink-2">
          ‘{activeFolder?.name ?? ""}’ 폴더에 스크랩 {scraps.filter((s) => s.folderId === activeFolder?.id).length}건이 남아 있어요.
        </p>
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => {
              if (activeFolder) deleteFolder(activeFolder.id, "keep");
              setFilter("all");
              setSheet(null);
            }}
            className={darkButtonClass}
          >
            스크랩 유지하고 폴더만 삭제
          </button>
          <button
            type="button"
            onClick={() => {
              if (activeFolder) deleteFolder(activeFolder.id, "delete");
              setFilter("all");
              setSheet(null);
            }}
            className={cn(grayButtonClass, "h-12 rounded-md")}
          >
            폴더와 스크랩 모두 삭제
          </button>
          <button type="button" onClick={() => setSheet(null)} className="touch-48 h-11 t-text font-bold text-ink-2">
            취소
          </button>
        </div>
      </BottomSheet>

    </>
  );
}
