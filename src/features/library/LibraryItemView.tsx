"use client";

import { ChevronLeft } from "lucide-react";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { PageLoading } from "@/components/layout/PageLoading";
import { DarkButtonLink, SearchIconLink, darkButtonClass, grayButtonClass } from "@/components/wf";
import { formatDate } from "@/lib/flow";
import { cn } from "@/lib/utils";
import { useSession } from "@/store/session";
import { SCRAP_KIND_TEXT, moveScrap, removeScrap, setMemo, useLibrary, type Folder, type Scrap } from "@/store/library";
import { DEFAULT_FOLDER, type EventStates } from "./LibraryView";

/**
 * 23 저장 자료 상세 (이동준 MVP): 저장 당시 내용, 폴더 이동, 내 메모, 현재 사건 상세로 돌아가기.
 * 저장 당시 내용은 바뀌지 않는다. 사건이 내려가거나 정정되면 안내를 함께 보여준다.
 */
export function LibraryItemView({ id, eventStates }: { id: string; eventStates: EventStates }) {
  const session = useSession();
  const library = useLibrary();
  if (session === undefined || library === undefined) return <PageLoading />;
  const scrap = session?.mode === "member" ? library.scraps.find((s) => s.id === id) : undefined;
  if (!scrap) {
    return (
      <>
        <Header />
        <main className="flex flex-1 flex-col px-5 pt-8">
          <p className="t-heading-section">{session?.mode === "member" ? "이 자료를 찾지 못했어요." : "보관함은 로그인하면 볼 수 있어요."}</p>
          <p className="mt-3 t-body-sm text-ink-2">
            {session?.mode === "member" ? "이미 삭제했거나 다른 기기에서 저장한 자료예요." : "로그인하면 저장한 자료를 다시 볼 수 있어요."}
          </p>
          <DarkButtonLink href={session?.mode === "member" ? "/library" : "/login"} className="mt-8">
            {session?.mode === "member" ? "보관함으로" : "로그인하기"}
          </DarkButtonLink>
        </main>
      </>
    );
  }
  return <Item key={scrap.id} scrap={scrap} folders={library.folders} state={scrap.eventId ? eventStates[scrap.eventId] : undefined} />;
}

function Header({ onDelete }: { onDelete?: () => void }) {
  return (
    <header className="app-header torn-top">
      <Link href="/library" className="touch-48 flex min-w-0 items-center gap-3 t-screen active:text-action-pressed">
        <ChevronLeft aria-hidden size={24} strokeWidth={2} className="shrink-0" />
        <span>보관함</span>
      </Link>
      <div className="flex shrink-0 items-center gap-6">
        {onDelete && (
          <button type="button" onClick={onDelete} className="touch-48 t-label-md text-ink-3 active:text-ink">
            삭제
          </button>
        )}
        <SearchIconLink href="/search" />
      </div>
    </header>
  );
}

function Item({ scrap, folders, state }: { scrap: Scrap; folders: Folder[]; state: EventStates[string] | undefined }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [memo, setMemoText] = useState(scrap.memo);
  const [sheet, setSheet] = useState<null | "folder" | "delete">(null);
  const folderName = folders.find((f) => f.id === scrap.folderId)?.name ?? DEFAULT_FOLDER;
  const eventGone = scrap.eventId !== null && (state === undefined || state.status === "withdrawn");
  const sources = scrap.sources.map((n) => `[${n}]`).join("");

  function saveMemo() {
    if (memo !== scrap.memo) setMemo(scrap.id, memo);
    setEditing(false);
  }

  return (
    <>
      <Header onDelete={() => setSheet("delete")} />
      <main className="flex flex-1 flex-col px-5 pt-6">
        <p className="t-meta text-ink-2">
          저장 당시<span aria-hidden>&nbsp;&nbsp;&nbsp;·&nbsp;&nbsp;&nbsp;</span>
          {formatDate(scrap.savedAt.slice(0, 10))}
        </p>
        <h1 className="mt-2 t-heading-md">{scrap.title}</h1>

        <section aria-labelledby="saved-title" className="mt-8">
          <h2 id="saved-title" className="flex items-center gap-3 t-heading-section">
            <span aria-hidden className="h-1 w-6 shrink-0 bg-link" />
            저장한 {SCRAP_KIND_TEXT[scrap.kind]}
          </h2>
          <div className="mt-4 rounded-md bg-card p-4 t-body-sm shadow-default">
            {scrap.body && (
              <p>
                {scrap.body}
                {sources && <span>&nbsp;&nbsp;{sources}</span>}
              </p>
            )}
            <p className={cn(scrap.body ? "" : "font-bold")}>
              {scrap.meta}
              {!scrap.body && sources && <span>&nbsp;&nbsp;{sources}</span>}
              {scrap.url && (
                <a href={scrap.url} target="_blank" rel="noopener noreferrer" className="ml-2 inline-flex text-link active:text-link-pressed">
                  원문 보기 <span aria-hidden>&nbsp;↗</span>
                  <span className="sr-only">(새 창)</span>
                </a>
              )}
            </p>
            {scrap.aiSummary && <p className="mt-2 t-meta text-ink-2">AI가 정리한 요약을 저장했어요.</p>}
          </div>
        </section>

        {/* Figma 21-A 의 사과 든 두더지는 오너 요청으로 일단 뺐다 (2026-12-24). 그 자리 간격 80 → 32 */}
        <div className="relative mt-8 flex h-[52px] items-center justify-between rounded-md bg-card px-4 shadow-default">
          <span className="t-label-lg">{folderName}</span>
          <button type="button" onClick={() => setSheet("folder")} className="touch-48 t-label-md text-link active:text-link-pressed">
            폴더 이동 <span aria-hidden>&nbsp;›</span>
          </button>
        </div>

        <section aria-labelledby="memo-title" className="mt-12">
          <div className="flex items-center justify-between">
            <h2 id="memo-title" className="flex items-center gap-3 t-heading-section">
              <span aria-hidden className="h-1 w-6 shrink-0 bg-link" />
              내 메모
            </h2>
            {!editing && (
              <button type="button" onClick={() => setEditing(true)} className="touch-48 t-label-sm text-link active:text-link-pressed">
                {scrap.memo ? "수정" : "추가"}
              </button>
            )}
          </div>
          {editing ? (
            <div className="mt-4 flex flex-col gap-3">
              <label htmlFor="memo" className="sr-only">
                내 메모
              </label>
              <textarea
                id="memo"
                autoFocus
                value={memo}
                maxLength={1000}
                rows={4}
                onChange={(e) => setMemoText(e.target.value)}
                placeholder="면접에서 쓸 포인트를 적어 두세요"
                className="paper-well p-4 t-body-sm outline-none"
              />
              <div className="flex justify-end gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setMemoText(scrap.memo);
                    setEditing(false);
                  }}
                  className="touch-48 t-label-md text-ink-3"
                >
                  취소
                </button>
                <button type="button" onClick={saveMemo} className="touch-48 t-label-md text-link">
                  저장
                </button>
              </div>
            </div>
          ) : (
            <p className="mt-4 whitespace-pre-line rounded-md bg-card p-4 t-body-sm shadow-default">
              {scrap.memo.trim() || "아직 메모가 없어요."}
            </p>
          )}
        </section>

        <p className="mt-8 t-meta text-ink-2">
          {eventGone
            ? "저장한 사건이 흐름에서 내려갔어요. 저장한 내용은 그대로 남아 있어요."
            : state?.status === "corrected"
              ? `저장한 뒤 사건이 정정되었어요. ${state.correctionNote ?? ""}`
              : "정정된 자료는 안내와 함께 표시해요."}
        </p>
        {scrap.eventId && !eventGone ? (
          <DarkButtonLink href={`/events/${scrap.eventId}`} className="mt-8 mb-6">
            현재 사건 상세 보기
          </DarkButtonLink>
        ) : scrap.articleId ? (
          <DarkButtonLink href={`/articles/${scrap.articleId}?from=${encodeURIComponent(`/library/${scrap.id}`)}`} className="mt-8 mb-6">
            기사 다시 보기
          </DarkButtonLink>
        ) : null}
      </main>

      <BottomSheet open={sheet === "folder"} onClose={() => setSheet(null)} title="폴더 이동">
        <ul className="flex flex-col">
          {[{ id: null as string | null, name: DEFAULT_FOLDER }, ...folders].map((f) => {
            const on = (scrap.folderId ?? null) === f.id;
            return (
              <li key={f.id ?? "default"}>
                <button
                  type="button"
                  aria-current={on}
                  onClick={() => {
                    moveScrap(scrap.id, f.id);
                    setSheet(null);
                  }}
                  className={cn("flex h-12 w-full items-center rounded-md px-3 t-body-md active:bg-surface", on && "bg-paper font-medium")}
                >
                  {on && <span aria-hidden>✓&nbsp;</span>}
                  {f.name}
                </button>
              </li>
            );
          })}
        </ul>
        {folders.length === 0 && <p className="mt-3 t-body-sm text-ink-2">보관함에서 ‘＋ 새 폴더’로 폴더를 만들 수 있어요.</p>}
      </BottomSheet>

      <BottomSheet open={sheet === "delete"} onClose={() => setSheet(null)} title="이 자료를 삭제할까요?">
        <p className="mb-5 t-body-sm text-ink-2">메모도 함께 지워져요.</p>
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => {
              removeScrap(scrap.id);
              setSheet(null);
              router.replace("/library");
            }}
            className={darkButtonClass}
          >
            삭제
          </button>
          <button type="button" onClick={() => setSheet(null)} className={grayButtonClass}>
            취소
          </button>
        </div>
      </BottomSheet>
    </>
  );
}
