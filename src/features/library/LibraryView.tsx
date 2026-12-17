"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FolderPlus, LogOut, Search, Trash2 } from "lucide-react";
import { AiBadge, Button, ButtonLink, Chip, Notice } from "@/components/ui";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { PageLoading } from "@/components/layout/PageLoading";
import { formatDate } from "@/lib/flow";
import { normalizeQuery } from "@/lib/flow";
import { signOut, useSession } from "@/store/session";
import {
  SCRAP_KIND_TEXT,
  createFolder,
  deleteFolder,
  moveScrap,
  removeScrap,
  renameFolder,
  setMemo,
  useLibrary,
  type Folder,
  type Scrap,
} from "@/store/library";

/** 저장한 사건이 지금 어떤 상태인지 (내려감·정정 안내용) */
export type EventStates = Record<string, { status: "published" | "withdrawn" | "corrected"; correctionNote: string | null }>;

/** 보관함 (FR-12): 스크랩 목록, 폴더, 메모, 기준일·저장 당시 표시, 보관함 검색 */
export function LibraryView({ eventStates }: { eventStates: EventStates }) {
  const session = useSession();
  const library = useLibrary();
  const router = useRouter();

  if (session === undefined || library === undefined) return <PageLoading />;

  if (session?.mode !== "member") {
    return (
      <main className="flex flex-1 flex-col gap-4 px-5 pt-6">
        <h1 className="t-heading-sm">보관함</h1>
        <Notice>보관함은 계정에 저장돼요. 로그인하면 사건·요약·기사를 모으고 메모를 남길 수 있어요.</Notice>
        <ButtonLink href="/login">로그인하기</ButtonLink>
      </main>
    );
  }

  return (
    <LibraryBody
      scraps={library.scraps}
      folders={library.folders}
      eventStates={eventStates}
      onSignOut={() => {
        signOut();
        router.replace("/login");
      }}
    />
  );
}

type Filter = "all" | "none" | string;

function LibraryBody({
  scraps,
  folders,
  eventStates,
  onSignOut,
}: {
  scraps: Scrap[];
  folders: Folder[];
  eventStates: EventStates;
  onSignOut: () => void;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [sheet, setSheet] = useState<null | "create" | "rename" | "delete">(null);
  const [folderName, setFolderName] = useState("");

  const activeFolder = folders.find((f) => f.id === filter) ?? null;
  const q = normalizeQuery(query);
  const shown = scraps
    .filter((s) => (filter === "all" ? true : filter === "none" ? s.folderId === null : s.folderId === filter))
    .filter((s) => !q || [s.title, s.body, s.meta, s.memo].join(" ").toLowerCase().includes(q));

  return (
    <>
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between bg-paper/95 px-2 backdrop-blur">
        <Link href="/" className="flex h-12 items-center rounded-md px-3 t-heading-xs active:bg-neutral-200">
          ‹ 보관함
        </Link>
        <button
          type="button"
          onClick={onSignOut}
          className="flex h-12 items-center gap-1 rounded-md px-3 t-label-md text-ink-2 active:bg-neutral-200"
        >
          <LogOut aria-hidden size={18} /> 로그아웃
        </button>
      </header>
      <main className="flex flex-1 flex-col gap-4 px-5 pb-12">
        <label className="flex h-[52px] items-center gap-2 rounded-md border border-line bg-surface px-4 shadow-default">
          <Search aria-hidden size={20} className="text-ink-3" />
          <span className="sr-only">보관함 검색</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="스크랩·메모 검색"
            className="h-full flex-1 bg-transparent t-body-md outline-none placeholder:text-ink-3"
          />
        </label>

        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1" role="group" aria-label="폴더">
          <Chip selected={filter === "all"} onClick={() => setFilter("all")} className="h-11 shrink-0">
            전체 {scraps.length}
          </Chip>
          <Chip selected={filter === "none"} onClick={() => setFilter("none")} className="h-11 shrink-0">
            폴더 없음
          </Chip>
          {folders.map((f) => (
            <Chip key={f.id} selected={filter === f.id} onClick={() => setFilter(f.id)} className="h-11 shrink-0">
              {f.name} {scraps.filter((s) => s.folderId === f.id).length}
            </Chip>
          ))}
          <button
            type="button"
            onClick={() => {
              setFolderName("");
              setSheet("create");
            }}
            className="flex h-12 shrink-0 items-center gap-1 rounded-md px-3 t-label-md text-link active:bg-neutral-200"
          >
            <FolderPlus aria-hidden size={18} /> 폴더 만들기
          </button>
        </div>

        {activeFolder && (
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setFolderName(activeFolder.name);
                setSheet("rename");
              }}
            >
              이름 바꾸기
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setSheet("delete")}>
              폴더 삭제
            </Button>
          </div>
        )}

        {scraps.length === 0 ? (
          <Notice>아직 담은 스크랩이 없어요. 사건·요약 문단·타임라인 단계·기사 카드의 북마크를 눌러 담아 보세요.</Notice>
        ) : shown.length === 0 ? (
          <Notice>{q ? "결과가 없어요." : "이 폴더에 담은 스크랩이 없어요."}</Notice>
        ) : (
          <ul className="flex flex-col gap-3">
            {shown.map((s) => (
              <li key={s.id}>
                <ScrapCard scrap={s} folders={folders} state={s.eventId ? eventStates[s.eventId] : undefined} />
              </li>
            ))}
          </ul>
        )}
      </main>

      <BottomSheet
        open={sheet === "create" || sheet === "rename"}
        onClose={() => setSheet(null)}
        title={sheet === "rename" ? "폴더 이름 바꾸기" : "폴더 만들기"}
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
          <label className="t-label-md text-ink-2" htmlFor="folder-name">
            폴더 이름 (30자까지)
          </label>
          <input
            id="folder-name"
            value={folderName}
            maxLength={30}
            onChange={(e) => setFolderName(e.target.value)}
            placeholder="예: 삼성 면접 준비"
            className="h-[52px] rounded-md border border-line bg-surface px-4 t-body-md outline-none"
          />
          <Button type="submit" disabled={!folderName.trim()}>
            저장
          </Button>
        </form>
      </BottomSheet>

      <BottomSheet open={sheet === "delete"} onClose={() => setSheet(null)} title={`‘${activeFolder?.name ?? ""}’ 폴더를 지울까요?`}>
        <p className="mb-5 t-body-sm text-ink-2">
          폴더 안의 스크랩 {scraps.filter((s) => s.folderId === activeFolder?.id).length}건을 어떻게 할지 골라 주세요.
        </p>
        <div className="flex flex-col gap-2">
          <Button
            onClick={() => {
              if (activeFolder) deleteFolder(activeFolder.id, "keep");
              setFilter("all");
              setSheet(null);
            }}
          >
            폴더만 지우고 스크랩은 남기기
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              if (activeFolder) deleteFolder(activeFolder.id, "delete");
              setFilter("all");
              setSheet(null);
            }}
          >
            스크랩도 함께 지우기
          </Button>
          <Button variant="ghost" size="md" onClick={() => setSheet(null)}>
            취소
          </Button>
        </div>
      </BottomSheet>
    </>
  );
}

function ScrapCard({
  scrap,
  folders,
  state,
}: {
  scrap: Scrap;
  folders: Folder[];
  state: EventStates[string] | undefined;
}) {
  const [memo, setMemoText] = useState(scrap.memo);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const eventGone = scrap.eventId !== null && (state === undefined || state.status === "withdrawn");

  return (
    <article className="flex flex-col gap-3 bg-surface p-4">
      <div className="flex flex-wrap items-center gap-1.5 t-meta text-ink-3">
        <span className="shrink-0 whitespace-nowrap rounded-sm bg-neutral-200 px-1.5 t-label-sm leading-6 text-ink">{SCRAP_KIND_TEXT[scrap.kind]}</span>
        {scrap.aiSummary && <AiBadge />}
        {scrap.basisDate && <span>{formatDate(scrap.basisDate)} 기준</span>}
        {scrap.sources.length > 0 && <span className="text-link">{scrap.sources.map((n) => `[${n}]`).join("")}</span>}
      </div>
      <div className="flex flex-col gap-1">
        <h2 className="t-label-lg">{scrap.title}</h2>
        {scrap.body && <p className="t-body-sm text-ink-2">{scrap.body}</p>}
        {scrap.meta && <p className="t-meta text-ink-3">{scrap.meta}</p>}
        <p className="t-meta text-ink-3">저장 {formatDate(scrap.savedAt.slice(0, 10))} · 저장 당시 내용이에요</p>
      </div>

      {eventGone && (
        <p role="note" className="rounded-sm bg-highlight-soft px-3 py-2 t-body-sm">
          저장한 사건이 흐름에서 내려갔어요. 저장한 내용은 그대로 남아 있어요.
        </p>
      )}
      {state?.status === "corrected" && (
        <p role="note" className="rounded-sm bg-highlight-soft px-3 py-2 t-body-sm">
          저장한 뒤 사건이 정정되었어요. {state.correctionNote}
        </p>
      )}

      <div className="flex flex-wrap gap-x-4">
        {scrap.eventId && !eventGone && (
          <Link href={`/events/${scrap.eventId}/related`} className="flex h-12 items-center t-label-md text-link">
            현재 흐름에서 보기 ›
          </Link>
        )}
        {scrap.articleId && (
          <Link href={`/articles/${scrap.articleId}`} className="flex h-12 items-center t-label-md text-link">
            기사 보기 ›
          </Link>
        )}
        {scrap.url && (
          <a href={scrap.url} target="_blank" rel="noopener noreferrer" className="flex h-12 items-center t-label-md text-link">
            원문 ↗<span className="sr-only">(새 창)</span>
          </a>
        )}
      </div>

      <label className="flex flex-col gap-1">
        <span className="t-label-sm text-ink-2">메모</span>
        <textarea
          value={memo}
          maxLength={1000}
          rows={2}
          onChange={(e) => setMemoText(e.target.value)}
          onBlur={() => memo !== scrap.memo && setMemo(scrap.id, memo)}
          placeholder="면접·자소서에 쓸 포인트를 적어 두세요"
          className="rounded-md border border-line bg-surface p-3 t-body-sm outline-none"
        />
      </label>

      <div className="flex items-center justify-between gap-2">
        <label className="flex items-center gap-2 t-label-sm text-ink-2">
          폴더
          <select
            value={scrap.folderId ?? ""}
            onChange={(e) => moveScrap(scrap.id, e.target.value || null)}
            className="h-12 rounded-md border border-line bg-surface px-2 t-label-md text-ink"
          >
            <option value="">폴더 없음</option>
            {folders.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </label>
        {confirmDelete ? (
          <span className="flex items-center gap-1">
            <Button variant="secondary" size="sm" onClick={() => setConfirmDelete(false)}>
              취소
            </Button>
            <Button size="sm" onClick={() => removeScrap(scrap.id)}>
              삭제
            </Button>
          </span>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="flex size-12 items-center justify-center rounded-md text-ink-2 active:bg-neutral-200"
            aria-label="스크랩 삭제"
          >
            <Trash2 aria-hidden size={20} />
          </button>
        )}
      </div>
    </article>
  );
}
