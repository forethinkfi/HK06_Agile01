"use client";

import { ArrowUpRight, Check, ChevronLeft, ChevronRight, Ellipsis, Folder as FolderIcon, FolderInput, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ButtonLink, NewsSummaryCard, SectionTitle, buttonClass } from "@/components/ui";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { PageLoading } from "@/components/layout/PageLoading";
import { DarkButtonLink, Rule } from "@/components/wf";
import { formatDate } from "@/lib/flow";
import { cn } from "@/lib/utils";
import { useSession } from "@/store/session";
import { SCRAP_KIND_TEXT, folderAccepts, folderKindOf, moveScrap, removeScrap, setMemo, useLibrary, type Folder, type Scrap } from "@/store/library";
import { DEFAULT_FOLDER, type EventStates } from "./LibraryView";
import { headerTitleSlotClass } from "@/components/layout/TopBar";
import { Mole } from "@/components/ui/Mole";
import { EventTimeline, type TimelineStepView } from "@/features/event/EventClient";

/**
 * 23 저장 자료 상세 (Figma 2063:10265): 갈래·제목·저장일 → 저장한 내용 카드 → 폴더 이동 드롭다운 → 내 메모
 * → 관리하기(삭제) → 현재 사건 상세로 돌아가기. 내용물 직계 간격 64, 구역은 소제목 → 32 → 내용.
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
        <main className="flex flex-1 flex-col px-5 pt-6">
          <p className="t-heading-xs">{session?.mode === "member" ? "이 자료를 찾지 못했어요." : "보관함은 로그인하면 볼 수 있어요."}</p>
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
  return <Item key={scrap.id} scrap={scrap} folders={library.folders.filter((f) => f.id === scrap.folderId || folderAccepts(f, folderKindOf(scrap.kind), library.scraps.filter((s) => s.id !== scrap.id)))} state={scrap.eventId ? eventStates[scrap.eventId] : undefined} />;
}

function Header() {
  return (
    <header className="app-header torn-top">
      <Link href="/library" aria-label="뒤로 가기" className="touch-48 flex shrink-0 items-center text-ink active:text-action-pressed">
        <ChevronLeft aria-hidden size={24} strokeWidth={2} />
      </Link>
      <h1 className={headerTitleSlotClass}>
          <span className="min-w-0 truncate t-page">보관함</span>
        </h1>
    </header>
  );
}

function Item({ scrap, folders, state }: { scrap: Scrap; folders: Folder[]; state: EventStates[string] | undefined }) {
  const router = useRouter();
  const [memo, setMemoText] = useState(scrap.memo);
  const [sheet, setSheet] = useState<null | "delete">(null);
  const [moveNote, setMoveNote] = useState("");
  const [savedNote, setSavedNote] = useState("");
  const eventGone = scrap.eventId !== null && (state === undefined || state.status === "withdrawn");
  // 사건 스크랩이고 사건이 아직 흐름에 있으면 타임라인을 바로 보여준다
  const hasParts = (scrap.parts?.length ?? 0) > 0;
  const timelineFirst = scrap.kind === "event" && scrap.eventId !== null && !eventGone;
  const sources = scrap.sources.map((n) => `[${n}]`).join("");
  const kind = SCRAP_KIND_TEXT[scrap.kind];
  // 맨 위 갈래 줄 (Figma '모빌리티 / 12월 / 자율주행 셔틀 유료화'): 종류와 저장 당시 보조 정보
  const trail = [kind, ...(scrap.meta ?? "").split(" · ").filter(Boolean)].join(" / ");
  // 사건이 내려갔거나 정정됐을 때만 안내한다
  const notice = eventGone
    ? "저장한 사건이 흐름에서 내려갔어요. 저장한 내용은 그대로 남아 있어요."
    : state?.status === "corrected"
      ? `저장한 뒤 사건이 정정되었어요. ${state.correctionNote ?? ""}`
      : null;

  function saveMemo() {
    if (memo !== scrap.memo) setMemo(scrap.id, memo);
    setSavedNote("메모를 저장했어요.");
  }

  // NEWS_SummaryCard white: 매체·날짜 + 오른쪽 슬롯, 제목 18, 저장 당시 내용
  const original = scrap.url?.trim() ? (
    <a href={scrap.url} target="_blank" rel="noopener noreferrer" className="touch-48 active:text-link-pressed">
      원문<span className="sr-only"> 보기 (새 창)</span>
    </a>
  ) : undefined;
  const card = (right: ReactNode) => (
    <NewsSummaryCard
      tone="white"
      meta={scrap.meta ?? undefined}
      right={right}
      title={scrap.title}
      titleAs="h3"
      descriptionClamp={0}
      description={
        scrap.body || sources || scrap.aiSummary ? (
          <>
            {scrap.body}
            {sources && <span className="whitespace-nowrap text-link">&nbsp;&nbsp;{sources}</span>}
            {scrap.aiSummary && <span className="mt-2 block t-meta text-ink-2">AI가 정리한 요약을 저장했어요.</span>}
          </>
        ) : undefined
      }
    />
  );

  return (
    <>
      <Header />
      <main className="flex flex-1 flex-col gap-8 px-5 pt-6 pb-[84px]">
        {/* 저장한 사건: 구분선 → 타임라인 소제목 16 (오너 요청 2026-12-26, 다른 화면은 32) */}
        <div className={cn("flex flex-col gap-4", timelineFirst && "-mb-4")}>
          <div className="flex flex-col gap-4">
            <p className="t-meta text-ink-2">{trail}</p>
            <h2 className="t-heading-md">{scrap.title}</h2>
            {/* 저장한 사건은 흐름 요약 설명을 제목 바로 아래에 (오너 요청 2026-12-26) */}
            {timelineFirst && scrap.body && <p className="t-body-sm text-ink-2">{scrap.body}</p>}
            {/* 저장일 줄 오른쪽 끝 ⋯ 메뉴: 폴더 이동 · 삭제하기 (오너 요청 2026-12-26, 예전 '폴더 이동'·'관리하기' 구역 대신) */}
            <div className="flex items-center justify-between gap-3">
              <p className="t-meta text-ink-2">저장 {formatDate(scrap.savedAt.slice(0, 10))}</p>
              <MoreMenu
                label={`${kind} 더 보기`}
                folders={[{ id: null as string | null, name: DEFAULT_FOLDER }, ...folders]}
                currentFolderId={scrap.folderId ?? null}
                onMove={(f) => {
                  moveScrap(scrap.id, f.id);
                  setMoveNote(`${f.name}(으)로 옮겼어요.`);
                }}
                onDelete={() => setSheet("delete")}
              />
              <span role="status" className="sr-only">
                {moveNote}
              </span>
            </div>
          </div>
          <Rule />
        </div>

        {/* 기사는 다시 보기 버튼 유지. 사건은 버튼 대신 타임라인을 바로 보여준다 (오너 요청 2026-12-26) */}
        {!scrap.eventId && scrap.articleId && !hasParts ? (
          <ButtonLink href={`/articles/${scrap.articleId}?from=${encodeURIComponent(`/library/${scrap.id}`)}`}>기사 다시 보기</ButtonLink>
        ) : null}

        {timelineFirst && scrap.eventId ? (
          // 저장한 사건: '저장한 사건' 카드 대신 현재 타임라인을 맨 위에 (오너 요청 2026-12-26)
          <SavedTimeline eventId={scrap.eventId} />
        ) : (
          hasParts ? (
            // 사실·맥락·영향으로 저장한 기사: 소제목 없이 카드만, 매체·날짜와 원문 보기는 맨 아래 (오너 요청 2026-12-26)
            <section aria-label={`저장한 ${kind}`}>
              <SavedParts scrap={scrap} />
            </section>
          ) : (
            <section aria-labelledby="saved-title" className="flex flex-col gap-8">
              <SectionTitle id="saved-title">저장한 {kind}</SectionTitle>
              {card(original)}
            </section>
          )
        )}

        {/* 내 메모: 늘 적을 수 있는 칸으로 (오너 요청 2026-12-26). 소제목과 칸 사이 16 */}
        <section aria-labelledby="memo-title" className="flex flex-col gap-4">
          <SectionTitle id="memo-title">내 메모</SectionTitle>
          <div className="flex flex-col gap-4">
            <label htmlFor="memo" className="sr-only">
              내 메모
            </label>
            <textarea
              id="memo"
              value={memo}
              maxLength={1000}
              rows={4}
              onChange={(e) => {
                setMemoText(e.target.value);
                setSavedNote("");
              }}
              placeholder="면접에서 쓸 포인트를 적어 두세요"
              className="paper-well p-4 t-body-sm outline-none"
            />
            {notice && <p className="t-body-sm text-ink-2">{notice}</p>}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={memo === scrap.memo}
                onClick={() => {
                  setMemoText(scrap.memo);
                  setSavedNote("");
                }}
                className={buttonClass("outline")}
              >
                취소
              </button>
              <button type="button" disabled={memo === scrap.memo} onClick={saveMemo} className={buttonClass("primary")}>
                저장
              </button>
            </div>
            <p role="status" className={cn("t-meta text-ink-2", !savedNote && "sr-only")}>
              {savedNote}
            </p>
          </div>
        </section>
      </main>

      <BottomSheet open={sheet === "delete"} onClose={() => setSheet(null)} title="이 자료를 삭제할까요?">
        <p className="-mt-1 t-body-sm text-ink-2">메모도 함께 지워져요.</p>
        <div className="mt-4 flex flex-col gap-3">
          <button
            type="button"
            onClick={() => {
              removeScrap(scrap.id);
              setSheet(null);
              router.replace("/library");
            }}
            className={buttonClass("danger")}
          >
            삭제
          </button>
          <button type="button" onClick={() => setSheet(null)} className={buttonClass("text")}>
            취소
          </button>
        </div>
      </BottomSheet>
    </>
  );
}

/**
 * 저장한 기사: 저장 당시의 사실·맥락·영향을 기사 상세(18)와 같은 흰 카드로 (오너 요청 2026-12-26).
 * 맨 아래 안내 문구, 그 아래 '매체 · 날짜'와 작은 '원문 보기' 텍스트 링크 (예전 '기사 다시 보기' 버튼 대신).
 */
function SavedParts({ scrap }: { scrap: Scrap }) {
  const url = scrap.url?.trim() || null;
  const href = url || (scrap.articleId ? `/articles/${scrap.articleId}?from=${encodeURIComponent(`/library/${scrap.id}`)}` : null);
  return (
    <div className="flex flex-col gap-5">
      <div className="relative flex flex-col gap-5">
        <Mole pose="glasses" height={49} className="absolute -top-[24px] left-3 z-[1]" />
        {(scrap.parts ?? []).map((p) => (
          <div key={p.label} className="flex flex-col gap-2 rounded-md bg-card p-4">
            <SectionTitle as="h3">{p.label}</SectionTitle>
            <p className="t-body-sm text-ink-2">{p.text}</p>
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-2">
        {scrap.aiSummary && <p className="t-meta text-ink-2">AI가 기사로 정리한 사실·맥락·영향을 저장했어요.</p>}
        <p className="flex items-center justify-between gap-3 t-meta text-ink-2">
          <span className="min-w-0 truncate">{scrap.meta}</span>
          {href &&
            (url ? (
              <a href={href} target="_blank" rel="noopener noreferrer" className="touch-48 inline-flex shrink-0 items-center gap-1 t-label-sm text-link active:text-link-pressed">
                원문 보기 <ArrowUpRight aria-hidden size={14} strokeWidth={2} />
                <span className="sr-only">(새 창)</span>
              </a>
            ) : (
              <Link href={href} className="touch-48 shrink-0 t-label-sm text-link active:text-link-pressed">
                기사 보기
              </Link>
            ))}
        </p>
      </div>
    </div>
  );
}

/** 저장한 사건의 현재 타임라인 (사건 상세 10과 같은 모양). 화면에 들어오면 서버에서 받아 온다 */
function SavedTimeline({ eventId }: { eventId: string }) {
  const [steps, setSteps] = useState<TimelineStepView[] | null | "error">(null);
  // 다시 시도할 때마다 올려 새로 받아 온다 (첫 요청이 실패해도 막히지 않게 — Codex QA 2026-12-26)
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let alive = true;
    fetch(`/api/events/${encodeURIComponent(eventId)}/timeline`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d: { steps: TimelineStepView[] }) => alive && setSteps(d.steps))
      .catch(() => alive && setSteps("error"));
    return () => {
      alive = false;
    };
  }, [eventId, attempt]);
  if (steps === null || steps === "error") {
    return (
      <section aria-labelledby="timeline-title" className="flex flex-col gap-4">
        <SectionTitle id="timeline-title">타임라인</SectionTitle>
        <p role="status" className="t-body-sm text-ink-2">
          {steps === null ? "타임라인을 불러오고 있어요." : "타임라인을 불러오지 못했어요."}
        </p>
        {steps === "error" && (
          <button
            type="button"
            onClick={() => {
              setSteps(null);
              setAttempt((n) => n + 1);
            }}
            className={buttonClass("outline")}
          >
            다시 불러오기
          </button>
        )}
      </section>
    );
  }
  return <EventTimeline steps={steps} />;
}

/**
 * ⋯ 더 보기 메뉴 (Lucide ellipsis 24, 오너 요청 2026-12-26). 누르면 버튼 아래 흰 메뉴 카드(모서리 8·기본 그림자, 줄 48):
 * '폴더 이동 ›'(Lucide folder-input · chevron-right)을 누르면 그 오른쪽으로 폴더 목록(Lucide folder, 지금 폴더는 check)이 펼쳐지고,
 * 화면 끝이라 자리가 모자라면 메뉴가 왼쪽으로 비켜 선다. '삭제하기'(Lucide trash-2)는 삭제 확인 시트.
 * 바깥 누르기·Esc 로 닫고(폴더 목록에서 Esc·← 는 한 단계 뒤로), 위아래 방향키로 옮긴다. Tab 은 메뉴를 닫고 다음 요소로.
 */
function MoreMenu({
  label,
  folders,
  currentFolderId,
  onMove,
  onDelete,
}: {
  label: string;
  folders: { id: string | null; name: string }[];
  currentFolderId: string | null;
  onMove: (folder: { id: string | null; name: string }) => void;
  onDelete: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [sub, setSub] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const mainRef = useRef<HTMLDivElement>(null);
  const subRef = useRef<HTMLDivElement>(null);
  const moveItem = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    mainRef.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus();
    function onDown(e: PointerEvent) {
      if (!wrap.current?.contains(e.target as Node)) {
        setOpen(false);
        setSub(false);
      }
    }
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  useEffect(() => {
    if (!sub) return;
    // 지금 폴더를 먼저, 없으면 첫 폴더 (Codex QA 2026-12-26)
    const list = subRef.current;
    (list?.querySelector<HTMLElement>("[aria-checked=true]") ?? list?.querySelector<HTMLElement>("[role=menuitemradio]"))?.focus();
  }, [sub]);

  /** 메뉴를 닫고 ⋯ 버튼으로 포커스를 돌린다 (시트가 닫힐 때 돌아올 자리가 되도록 — Codex QA 2026-12-26) */
  function close(refocus = true) {
    setOpen(false);
    setSub(false);
    if (refocus) button.current?.focus();
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (!open) return;
    if (e.key === "Tab") {
      // 기본 이동은 그대로 두고 메뉴만 닫는다
      setOpen(false);
      setSub(false);
      return;
    }
    if (e.key === "Escape" || (sub && e.key === "ArrowLeft")) {
      e.preventDefault();
      if (sub) {
        setSub(false);
        moveItem.current?.focus();
      } else close();
      return;
    }
    if (!sub && e.key === "ArrowRight" && document.activeElement === moveItem.current) {
      e.preventDefault();
      setSub(true);
      return;
    }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const list = [...((sub ? subRef : mainRef).current?.querySelectorAll<HTMLElement>("[role^=menuitem]") ?? [])];
    const i = list.findIndex((el) => el === document.activeElement);
    list[(i + (e.key === "ArrowDown" ? 1 : -1) + list.length) % list.length]?.focus();
  }

  const itemClass = "flex h-12 w-full items-center gap-2 px-4 text-left t-label-md active:bg-surface focus-visible:-outline-offset-2!";

  return (
    <div ref={wrap} className="relative shrink-0" onKeyDown={onKeyDown}>
      <button
        ref={button}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => (open ? close(false) : setOpen(true))}
        className="touch-48 -my-1 flex size-8 items-center justify-center rounded-md text-[#73777D] active:bg-surface"
      >
        {/* 색은 #73777D (오너 요청 2026-12-26) */}
        <Ellipsis aria-hidden size={24} strokeWidth={2} />
      </button>
      {open && (
        // 오른쪽 끝에 맞춘 한 줄: 폴더 목록이 열리면 그 폭만큼 메뉴가 왼쪽으로 비켜 서고 목록은 메뉴 오른쪽에 뜬다
        <div className="absolute top-full right-0 z-20 mt-2 flex items-start gap-1">
          <div ref={mainRef} role="menu" aria-label={label} className="w-[min(160px,calc((100vw-44px)/2))] overflow-hidden rounded-md bg-card py-1 shadow-default">
            <button
              ref={moveItem}
              type="button"
              role="menuitem"
              tabIndex={-1}
              aria-haspopup="menu"
              aria-expanded={sub}
              onClick={() => setSub((v) => !v)}
              className={cn(itemClass, "text-ink", sub && "bg-surface")}
            >
              <FolderInput aria-hidden size={18} strokeWidth={2} className="shrink-0" />
              <span className="flex-1">폴더 이동</span>
              <ChevronRight aria-hidden size={16} strokeWidth={2} className="shrink-0 text-ink-2" />
            </button>
            <button
              type="button"
              role="menuitem"
              tabIndex={-1}
              onClick={() => {
                close();
                onDelete();
              }}
              className={cn(itemClass, "text-negative")}
            >
              <Trash2 aria-hidden size={18} strokeWidth={2} className="shrink-0" />
              삭제하기
            </button>
          </div>
          <div
            ref={subRef}
            role="menu"
            aria-label="옮길 폴더"
            hidden={!sub}
            className="max-h-[248px] w-[min(160px,calc((100vw-44px)/2))] overflow-y-auto rounded-md bg-card py-1 shadow-default"
          >
            {folders.map((f) => {
              const on = f.id === currentFolderId;
              return (
                <button
                  key={f.id ?? "default"}
                  type="button"
                  role="menuitemradio"
                  aria-checked={on}
                  tabIndex={-1}
                  onClick={() => {
                    close();
                    if (!on) onMove(f);
                  }}
                  className={cn(itemClass, "text-ink", on && "font-bold")}
                >
                  <FolderIcon aria-hidden size={18} strokeWidth={2} className="shrink-0 text-ink-2" />
                  <span className="min-w-0 flex-1 truncate">{f.name}</span>
                  {on && <Check aria-hidden size={16} strokeWidth={2.5} className="shrink-0 text-link" />}
                </button>
              );
            })}
            {folders.length === 1 && <p className="px-4 py-2 t-meta text-ink-2">보관함의 ‘＋’로 폴더를 만들 수 있어요.</p>}
          </div>
        </div>
      )}
    </div>
  );
}
