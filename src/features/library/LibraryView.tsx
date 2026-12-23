"use client";

import { SectionTitle } from "@/components/ui";
import { ChevronDown, Plus, Search } from "lucide-react";
import { useRef, useState } from "react";
import Link from "next/link";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { PageLoading } from "@/components/layout/PageLoading";
import { DarkButtonLink, darkButtonClass, grayButtonClass } from "@/components/wf";
import { normalizeQuery } from "@/lib/flow";
import { cn } from "@/lib/utils";
import { useSession } from "@/store/session";
import {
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
const VIEW_TABS = [
  { id: "all", label: "전체" },
  { id: "event", label: "사건 흐름" },
  { id: "article", label: "기사" },
] as const;

export function LibraryView({ eventStates }: { eventStates: EventStates }) {
  const session = useSession();
  const library = useLibrary();

  if (session === undefined || library === undefined) return <PageLoading />;

  if (session?.mode !== "member") {
    return (
      <>
        <header className="app-header torn-top">
          <h1 className="t-screen">보관함</h1>
        </header>
        <main className="flex flex-1 flex-col px-5 pt-8">
          <SectionTitle as="p">보관함은 계정에 저장돼요.</SectionTitle>
          <p className="mt-3 t-body-sm text-ink-2">로그인하면 기사·사건·타임라인 단계를 모으고 메모를 남길 수 있어요.</p>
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
type Tab = "all" | "event" | "article";

/** 목록의 종류 표기 (22): 기사 / 사건 흐름. 단계와 AI 요약은 뒤에 덧붙인다 */
function kindText(s: Scrap) {
  return s.kind === "article" ? "기사" : s.kind === "summary" ? "사건 흐름 · AI 요약" : "사건 흐름";
}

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
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [memoOnly, setMemoOnly] = useState(false);
  const [deleteMode, setDeleteMode] = useState<"keep" | "delete" | null>(null);
  const [query, setQuery] = useState("");
  const [newestFirst, setNewestFirst] = useState(true);
  const [sheet, setSheet] = useState<null | "create" | "rename" | "delete" | "folders" | "manage">(null);
  const [folderName, setFolderName] = useState("");

  const activeFolder = folders.find((f) => f.id === filter) ?? null;
  const folderLabel = filter === "all" ? "모든 폴더" : filter === "none" ? DEFAULT_FOLDER : (activeFolder?.name ?? "모든 폴더");
  const q = normalizeQuery(query);
  const shown = scraps
    .filter((s) => (filter === "all" ? true : filter === "none" ? s.folderId === null : s.folderId === filter))
    .filter((s) => tab === "all" || (tab === "article") === (s.kind === "article"))
    .filter((s) => !memoOnly || s.memo.trim().length > 0)
    .filter((s) => !q || [s.title, s.body, s.meta, s.memo].join(" ").toLowerCase().includes(q))
    .sort((a, b) => (newestFirst ? b.savedAt.localeCompare(a.savedAt) : a.savedAt.localeCompare(b.savedAt)));
  const inFolder = scraps.filter((s) => s.folderId === activeFolder?.id).length;
  const folderOf = (s: Scrap) => folders.find((f) => f.id === s.folderId)?.name ?? DEFAULT_FOLDER;

  function openDelete() {
    setDeleteMode(null);
    setSheet("delete");
  }

  return (
    <>
      <header className="app-header torn-top">
        <h1 className="t-screen">보관함</h1>
      </header>

      {/* 22-A 빈 보관함: 저장한 자료도 폴더도 없을 때 */}
      {scraps.length === 0 && folders.length === 0 ? (
        <main className="flex flex-1 flex-col items-center justify-center px-5 pb-10 text-center">
          <p className="t-lead">아직 저장한 자료가 없어요</p>
          <p className="mt-3 max-w-[250px] t-body-sm text-ink-2">기사나 사건의 진행 단계를 저장하면 메모와 함께 여기에서 볼 수 있어요.</p>
          <DarkButtonLink href="/timeline" className="mt-8">
            관심 산업 홈으로 가기
          </DarkButtonLink>
          <Link href="/articles" className="touch-48 mt-4 t-label-md text-link active:text-link-pressed">
            전체 기사 보기 <span aria-hidden>&nbsp;›</span>
          </Link>
        </main>
      ) : (
        <main className="flex flex-1 flex-col px-5 pt-6">
          {/* Figma 22: 새 폴더는 본문 첫 줄, 검색 위 */}
          <button
            type="button"
            onClick={() => {
              setFolderName("");
              setSheet("create");
            }}
            className="touch-48 flex items-center gap-1 self-start t-label-md text-ink-2 active:text-ink"
          >
            <Plus aria-hidden size={16} />
            새 폴더
          </button>
          <form
            role="search"
            onSubmit={(e) => e.preventDefault()}
            className="flex h-[52px] items-center gap-3 paper-well px-4"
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
              className="h-full min-w-0 flex-1 bg-transparent t-body-md outline-none focus-visible:outline-none placeholder:text-ink-2"
            />
            <button type="submit" aria-label="검색" className="touch-48 shrink-0 text-ink">
              <Search aria-hidden size={24} strokeWidth={2} />
            </button>
          </form>

          {/* v1.15 드롭다운: 폴더 고르기 */}
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => setSheet("folders")}
            className="mt-3 flex h-[52px] w-full items-center justify-between gap-3 rounded-md bg-card px-4 t-label-lg shadow-default active:bg-surface"
          >
            <span className="min-w-0 truncate">{folderLabel}</span>
            <ChevronDown aria-hidden size={20} className="shrink-0" />
          </button>
          <div className="mt-3 flex items-center justify-between">
            <button
              type="button"
              aria-pressed={memoOnly}
              onClick={() => setMemoOnly((v) => !v)}
              className={cn("touch-48 t-label-md active:text-ink", memoOnly ? "font-bold text-ink" : "text-ink-2")}
            >
              {memoOnly && <span aria-hidden>✓ </span>}메모 있는 것만
            </button>
            <button type="button" onClick={() => setSheet("manage")} className="touch-48 t-label-md text-link active:text-link-pressed">
              폴더 관리
            </button>
          </div>

          <div
            role="tablist"
            aria-label="보기"
            onKeyDown={(e) => {
              // 방향키·Home·End 로 탭을 옮긴다 (roving tabindex)
              const i = VIEW_TABS.findIndex((t) => t.id === tab);
              const next =
                e.key === "ArrowRight" ? (i + 1) % VIEW_TABS.length
                : e.key === "ArrowLeft" ? (i - 1 + VIEW_TABS.length) % VIEW_TABS.length
                : e.key === "Home" ? 0
                : e.key === "End" ? VIEW_TABS.length - 1
                : -1;
              if (next < 0) return;
              e.preventDefault();
              setTab(VIEW_TABS[next].id);
              tabRefs.current[next]?.focus();
            }}
            className="mt-6 flex justify-center gap-10"
          >
            {VIEW_TABS.map((t, i) => {
              const on = tab === t.id;
              return (
                <button
                  key={t.id}
                  ref={(el) => {
                    tabRefs.current[i] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  tabIndex={on ? 0 : -1}
                  onClick={() => setTab(t.id)}
                  className={cn("touch-48 flex min-h-12 flex-col items-center justify-center gap-2 t-label-lg", on ? "font-bold text-link" : "text-ink-3")}
                >
                  {t.label}
                  <span aria-hidden className={cn("h-1 w-12", on ? "bg-link" : "bg-ink-3")} />
                </button>
              );
            })}
          </div>

          {scraps.length === 0 ? (
            <p className="mt-6 rounded-md bg-card p-4 t-body-sm text-ink-2 shadow-default">아직 저장한 자료가 없어요. 기사·사건·타임라인 단계의 ‘스크랩’이나 ‘저장’을 눌러 담아 보세요.</p>
          ) : shown.length === 0 ? (
            <p className="mt-6 rounded-md bg-card p-4 t-body-sm text-ink-2 shadow-default">
              {q ? "결과가 없어요." : memoOnly ? "메모를 남긴 자료가 없어요." : "여기에 담은 자료가 없어요."}
            </p>
          ) : (
            <ul className="mt-6 flex flex-col gap-3">
              {shown.map((s) => {
                const state = s.eventId ? eventStates[s.eventId] : undefined;
                const changed = s.eventId !== null && (state === undefined || state.status !== "published");
                const date = itemDate(s);
                return (
                  <li key={s.id}>
                    <Link href={`/library/${s.id}`} className="flex w-full flex-col gap-2 p-4 text-left paper-card">
                      <span className="flex w-full items-baseline justify-between gap-3">
                        <span className="t-meta text-ink-2">
                          {kindText(s)}
                          {date && (
                            <>
                              {" · "}
                              {date}
                              {s.kind === "step" && " 단계"}
                            </>
                          )}
                          {changed && <span className="ml-2 font-bold text-ink">· 바뀜</span>}
                        </span>
                        <span className="shrink-0 t-meta text-ink-3">{savedDate(s)} 저장</span>
                      </span>
                      <span className="t-heading-xs">{s.title}</span>
                      <span className="line-clamp-1 t-body-sm text-ink-2">
                        {folderOf(s)} / {s.memo.trim() || "메모 없음"}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="flex items-center justify-between pt-8 pb-6">
            <button type="button" onClick={() => setNewestFirst((v) => !v)} className="touch-48 t-label-md active:text-action-pressed">
              {newestFirst ? "최근 저장순" : "오래된 저장순"}
            </button>
            <button
              type="button"
              onClick={() => (activeFolder ? openDelete() : setSheet("manage"))}
              className="touch-48 t-label-md text-ink-3 active:text-ink"
            >
              폴더 삭제
            </button>
          </div>
        </main>
      )}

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
                className={cn("flex h-12 w-full items-center justify-between rounded-md px-3 t-body-md active:bg-surface", filter === o.id && "bg-paper font-medium")}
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
                  className="touch-48 h-11 px-2 t-label-sm text-ink-2"
                >
                  이름 바꾸기
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFilter(f.id);
                    openDelete();
                  }}
                  className="touch-48 h-11 px-2 t-label-sm text-ink-2"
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
          <label className="t-label-sm text-ink-2" htmlFor="folder-name">
            폴더 이름 (30자까지)
          </label>
          <input
            id="folder-name"
            value={folderName}
            maxLength={30}
            onChange={(e) => setFolderName(e.target.value)}
            placeholder="예: 자율주행 PM 면접"
            className="h-[52px] rounded-md bg-paper px-4 t-body-md outline-none focus-visible:ring-2 focus-visible:ring-ink"
          />
          <button type="submit" disabled={!folderName.trim()} className={cn(darkButtonClass, "disabled:bg-action-disabled disabled:text-ink-3 disabled:shadow-none")}>
            저장
          </button>
        </form>
      </BottomSheet>

      {/* 24 폴더 삭제 확인: 자료를 어떻게 할지 고른 뒤 삭제 */}
      <BottomSheet
        open={sheet === "delete"}
        onClose={() => setSheet(null)}
        title={inFolder ? "폴더 안의 자료는 어떻게 할까요?" : "이 폴더를 삭제할까요?"}
      >
        <p className="t-small text-ink-2">
          {inFolder
            ? `‘${activeFolder?.name ?? ""}’ 폴더에 스크랩 ${inFolder}건이 남아 있어요.`
            : `‘${activeFolder?.name ?? ""}’ 폴더는 비어 있어요.`}
        </p>
        {inFolder > 0 && (
          <fieldset className="mt-4">
            <legend className="sr-only">폴더 안의 자료 처리</legend>
            {(
              [
                { id: "keep", label: "스크랩 유지하고 폴더만 삭제" },
                { id: "delete", label: "폴더와 스크랩 모두 삭제" },
              ] as const
            ).map((o) => (
              <label key={o.id} className="flex h-12 items-center gap-3 t-text">
                <input
                  type="radio"
                  name="folder-delete"
                  checked={deleteMode === o.id}
                  onChange={() => setDeleteMode(o.id)}
                  className="size-4 accent-ink"
                />
                {o.label}
              </label>
            ))}
          </fieldset>
        )}
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button type="button" onClick={() => setSheet(null)} className={grayButtonClass}>
            취소
          </button>
          <button
            type="button"
            disabled={inFolder > 0 && deleteMode === null}
            onClick={() => {
              if (activeFolder) deleteFolder(activeFolder.id, deleteMode ?? "keep");
              setFilter("all");
              setSheet(null);
            }}
            className={cn(darkButtonClass, "disabled:bg-action-disabled disabled:text-ink-3 disabled:shadow-none")}
          >
            삭제
          </button>
        </div>
      </BottomSheet>

    </>
  );
}
