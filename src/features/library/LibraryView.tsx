"use client";

import { ButtonLink, SectionTitle, TitleText, buttonClass } from "@/components/ui";
import { Check, ChevronDown, ChevronLeft, CircleMinus, Ellipsis, Folders, Newspaper, Pencil, Plus, RouteArrowRight, Search, SlidersHorizontal, Trash2 } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { PageLoading } from "@/components/layout/PageLoading";
import { DarkButtonLink, Rule } from "@/components/wf";
import { normalizeQuery } from "@/lib/flow";
import { cn } from "@/lib/utils";
import { useSession } from "@/store/session";
import { headerTitleSlotClass } from "@/components/layout/TopBar";
import {
  createFolder,
  folderIsKind,
  type FolderKind,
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

/**
 * 보관함 (Figma 22 2063:9940 · 폴더 결과 2063:10106 · 22-A 빈 보관함 2063:11186):
 * 검색 → 탭(모든·기사·흐름 폴더)과 보기 드롭다운 → 폴더 그림 격자 → 수정하기(폴더 관리).
 * 폴더를 누르면 그 폴더의 자료 카드 목록, 검색하면 검색 결과 목록을 같은 자리에 보여준다.
 */
const VIEW_TABS = [
  { id: "all", label: "모든 폴더", icon: Folders },
  { id: "article", label: "기사 폴더", icon: Newspaper },
  { id: "event", label: "흐름 폴더", icon: RouteArrowRight },
] as const;

/** 보기 드롭다운 (DROPDOWN 454:120): 정렬·메모 거르기 */
const VIEW_OPTIONS = [
  { id: "all", label: "전체" },
  { id: "latest", label: "최신순" },
  { id: "oldest", label: "오래된 저장순" },
] as const;
type ViewOption = (typeof VIEW_OPTIONS)[number]["id"];

export function LibraryView({ eventStates }: { eventStates: EventStates }) {
  const session = useSession();
  const library = useLibrary();

  if (session === undefined || library === undefined) return <PageLoading />;

  if (session?.mode !== "member") {
    return (
      <>
        <header className="app-header torn-top">
          <h1 className={headerTitleSlotClass}>
          <span className="min-w-0 truncate t-page">보관함</span>
        </h1>
        </header>
        <main className="flex flex-1 flex-col px-5 pt-6">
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

/** 목록 카드 오른쪽 종류 표기 (Figma 22 폴더 결과: '사건 흐름 / 12.18') */
function kindText(s: Scrap) {
  return s.kind === "article" ? "기사" : "사건 흐름";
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

/** 사건(기사) 날짜 정렬 키: 사건 기준일, 없으면 보조 정보의 날짜(2026.01.06 / 2026.01), 그것도 없으면 저장일 */
function eventKey(s: Scrap): string {
  if (s.basisDate) return s.basisDate;
  const m = (s.meta ?? "").match(/(\d{4})\.(\d{2})(?:\.(\d{2}))?/);
  if (m) return m[3] ? `${m[1]}-${m[2]}-${m[3]}` : `${m[1]}-${m[2]}`;
  return s.savedAt;
}

/** 폴더 안 정렬 (오너 요청 2026-12-26) */
const SORT_OPTIONS = [
  { id: "event-desc", label: "사건 최신순" },
  { id: "event-asc", label: "사건 오래된순" },
  { id: "saved-desc", label: "저장 최신순" },
  { id: "saved-asc", label: "저장 오래된순" },
] as const;
type SortOption = (typeof SORT_OPTIONS)[number]["id"];

function compareScraps(a: Scrap, b: Scrap, sort: SortOption) {
  const key = sort.startsWith("event") ? eventKey : (s: Scrap) => s.savedAt;
  const c = key(a).localeCompare(key(b));
  return sort.endsWith("asc") ? c : -c;
}

/**
 * 폴더 안 ⋯ 메뉴 (Lucide ellipsis, #73777D): '메모 있는 것만' 켜고 끄기 + 정렬 4가지.
 * 흰 메뉴 카드(모서리 8·기본 그림자, 줄 48). 바깥 누르기·Esc·Tab 으로 닫고 위아래 방향키로 옮긴다.
 */
function FolderListMenu({
  memoOnly,
  onMemoOnly,
  sort,
  onSort,
}: {
  memoOnly: boolean;
  onMemoOnly: (v: boolean) => void;
  sort: SortOption;
  onSort: (v: SortOption) => void;
}) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    menu.current?.querySelector<HTMLElement>("[role^=menuitem]")?.focus();
    function onDown(e: PointerEvent) {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  function close() {
    setOpen(false);
    button.current?.focus();
  }

  const itemClass = "flex h-12 w-full items-center justify-between gap-2 px-4 text-left t-label-md text-ink active:bg-surface focus-visible:-outline-offset-2!";
  return (
    <div
      ref={wrap}
      className="relative shrink-0"
      onKeyDown={(e) => {
        if (!open) return;
        if (e.key === "Tab") return setOpen(false);
        if (e.key === "Escape") {
          e.preventDefault();
          return close();
        }
        if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
        e.preventDefault();
        const list = [...(menu.current?.querySelectorAll<HTMLElement>("[role^=menuitem]") ?? [])];
        const i = list.findIndex((el) => el === document.activeElement);
        list[(i + (e.key === "ArrowDown" ? 1 : -1) + list.length) % list.length]?.focus();
      }}
    >
      <button
        ref={button}
        type="button"
        aria-label="자료 거르기·정렬"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="touch-48 relative flex size-8 items-center justify-center rounded-md text-[#73777D] active:bg-surface"
      >
        <Ellipsis aria-hidden size={24} strokeWidth={2} />
        {memoOnly && <span aria-hidden className="absolute top-0.5 right-0.5 size-1.5 rounded-full bg-link" />}
      </button>
      {open && (
        <div ref={menu} role="menu" aria-label="자료 거르기·정렬" className="absolute top-full right-0 z-20 mt-2 w-48 overflow-hidden rounded-md bg-card py-1 shadow-default">
          <button
            type="button"
            role="menuitemcheckbox"
            aria-checked={memoOnly}
            tabIndex={-1}
            onClick={() => {
              onMemoOnly(!memoOnly);
              close();
            }}
            className={itemClass}
          >
            메모 있는 것만
            {memoOnly && <Check aria-hidden size={16} strokeWidth={2.5} className="shrink-0 text-link" />}
          </button>
          <div role="separator" className="mx-4 my-1 border-t border-line" />
          <div role="group" aria-label="정렬">
            {SORT_OPTIONS.map((o) => {
              const on = o.id === sort;
              return (
                <button
                  key={o.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={on}
                  tabIndex={-1}
                  onClick={() => {
                    onSort(o.id);
                    close();
                  }}
                  className={cn(itemClass, on && "text-link")}
                >
                  {o.label}
                  {on && <Check aria-hidden size={16} strokeWidth={2.5} className="shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function savedDate(s: Scrap) {
  return s.savedAt ? `${s.savedAt.slice(5, 7)}.${s.savedAt.slice(8, 10)}` : "";
}


/** FOLDER (1756:23050): 87×60 폴더 그림, 오른쪽 아래 12px 이름 두 줄. 연한 파랑(기본) · 코발트(진함) · 폴더 추가(+) */
export function FolderTile({
  name,
  tone = "default",
  label,
  pressed,
  onClick,
  badge,
  disabled,
}: {
  name: string;
  tone?: "default" | "dark" | "add";
  label: string;
  /** 고르기용일 때 선택 여부 (aria-pressed) */
  pressed?: boolean;
  onClick: () => void;
  /** 폴더 편집 중 왼쪽 위 표시: 삭제(Lucide circle-minus) · 이름 바꾸기(pencil) */
  badge?: "delete" | "rename";
  /** 편집 중 바꿀 수 없는 기본 폴더는 흐리게, 누를 수 없게 */
  disabled?: boolean;
}) {
  // v1.22 FOLDER (1756:23050) 71×49: 기본(연한 코발트)·진함(코발트, 흰 글자)·폴더 추가(+). 이름은 아래쪽 가운데 12 Medium 한 줄
  const src = tone === "dark" ? "/figma/F/folder-dark.svg" : tone === "add" ? "/figma/F/folder-add.svg" : "/figma/F/folder-default.svg";
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled}
      className="relative block h-[49px] w-[71px] active:opacity-80 disabled:opacity-40"
    >
      {/* 편집 중에는 그림만 흔들고 누르는 영역은 가만히 둔다 */}
      <span className={cn("absolute inset-0 block", badge && "folder-wiggle")}>
        {/* eslint-disable-next-line @next/next/no-img-element -- 71×49 고정 크기 Figma 폴더 그림(SVG) */}
        <img src={src} alt="" width={71} height={49} draggable={false} className="absolute inset-0 block" />
        {tone === "add" ? (
          <span aria-hidden className="absolute inset-x-0 top-[17px] flex justify-center text-link">
            <Plus size={20} strokeWidth={2} />
          </span>
        ) : (
          <span
            aria-hidden
            className={cn("absolute inset-x-[6px] bottom-[5px] truncate text-center t-label-sm", tone === "dark" ? "text-white" : "text-ink")}
          >
            {name}
          </span>
        )}
        {badge && (
          <span aria-hidden className="absolute -top-2 -left-2 flex size-6 items-center justify-center rounded-full bg-inverse text-paper ring-2 ring-card">
            {badge === "delete" ? <CircleMinus size={16} strokeWidth={2} /> : <Pencil size={14} strokeWidth={2} />}
          </span>
        )}
      </span>
    </button>
  );
}


/**
 * 보기 드롭다운 (DROPDOWN 454:120): 353×52 흰 버튼 + 20px chevron. 누르면 바로 아래에 흰 패널(모서리 8·그림자) 목록이 펼쳐진다.
 * 방향키·Home·End 로 옮기고 Enter·Space 로 고른다. Esc·바깥 누르기·Tab 으로 닫힌다.
 */
function ViewDropdown({ value, onChange, compact = false }: { value: ViewOption; onChange: (v: ViewOption) => void; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();
  const current = VIEW_OPTIONS.find((o) => o.id === value) ?? VIEW_OPTIONS[0];

  useEffect(() => {
    if (!open) return;
    listRef.current?.focus();
    function onPointer(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  function show() {
    setActive(Math.max(0, VIEW_OPTIONS.findIndex((o) => o.id === value)));
    setOpen(true);
  }

  function choose(i: number) {
    onChange(VIEW_OPTIONS[i].id);
    setOpen(false);
    buttonRef.current?.focus();
  }

  return (
    <div ref={rootRef} className={cn("relative", compact ? "shrink-0" : "w-full")}>
      <button
        ref={buttonRef}
        type="button"
        aria-label={compact ? `보기: ${current.label}` : undefined}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            show();
          }
        }}
        className={
          compact
            ? cn("touch-48 relative flex size-8 items-center justify-center rounded-md text-ink active:bg-surface", value !== "all" && "text-link")
            : "flex h-[52px] w-full items-center justify-between gap-3 rounded-md bg-card px-4 t-label-lg text-ink shadow-default active:bg-surface"
        }
      >
        {compact ? (
          <>
            <SlidersHorizontal aria-hidden size={16} strokeWidth={2} />
            {/* 거르기가 켜져 있으면 코발트 점 */}
            {value !== "all" && <span aria-hidden className="absolute top-0.5 right-0.5 size-1.5 rounded-full bg-link" />}
          </>
        ) : (
          <>
            <span className="min-w-0 truncate">
              <span className="sr-only">보기: </span>
              {current.label}
            </span>
            <ChevronDown aria-hidden size={20} className={cn("shrink-0 transition-transform", open && "rotate-180")} />
          </>
        )}
      </button>
      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          tabIndex={-1}
          aria-label="보기"
          aria-activedescendant={`${listId}-${active}`}
          onKeyDown={(e) => {
            const last = VIEW_OPTIONS.length - 1;
            if (e.key === "ArrowDown") setActive((i) => Math.min(last, i + 1));
            else if (e.key === "ArrowUp") setActive((i) => Math.max(0, i - 1));
            else if (e.key === "Home") setActive(0);
            else if (e.key === "End") setActive(last);
            else if (e.key === "Enter" || e.key === " ") choose(active);
            else if (e.key === "Escape") {
              setOpen(false);
              buttonRef.current?.focus();
            } else if (e.key === "Tab") {
              setOpen(false);
              return;
            } else return;
            e.preventDefault();
          }}
          className={cn(
            "absolute top-[calc(100%+4px)] z-20 flex flex-col rounded-md bg-card py-1 shadow-default outline-none ring-1 ring-black/5",
            compact ? "right-0 w-48" : "inset-x-0",
          )}
        >
          {VIEW_OPTIONS.map((o, i) => {
            const on = o.id === value;
            return (
              <li
                key={o.id}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={on}
                onPointerEnter={() => setActive(i)}
                onClick={() => choose(i)}
                className={cn(
                  "flex h-12 cursor-pointer items-center justify-between px-4 t-label-lg text-ink",
                  i === active && "bg-paper",
                  on && "text-link",
                )}
              >
                {o.label}
                {on && <Check aria-hidden size={20} className="shrink-0" />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/**
 * 옆으로 밀어 탭 바꾸기: 가로로 48px 넘게, 세로보다 크게 움직이면 왼쪽으로 밀 때 다음 탭, 오른쪽으로 밀 때 이전 탭.
 * 손가락·마우스 모두. 양 끝에서는 반대쪽 끝으로 이어진다 (흐름 폴더 → 모든 폴더, 오너 요청 2026-12-26). 밀었으면 바로 뒤의 클릭(폴더 열기)은 막는다.
 */
function useSwipeTabs(tab: Tab, setTab: (t: Tab) => void) {
  // 탭이 바뀌어 다시 그려져도 밀기 상태가 남도록 ref 에 둔다 (Codex QA 2026-12-26: 지역 변수면 밀고 난 클릭이 폴더를 연다)
  const startRef = useRef<{ x: number; y: number } | null>(null);
  const swipedRef = useRef(false);
  return {
    onPointerDown: (e: React.PointerEvent) => {
      startRef.current = { x: e.clientX, y: e.clientY };
      swipedRef.current = false;
    },
    onPointerUp: (e: React.PointerEvent) => {
      const start = startRef.current;
      if (!start) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      startRef.current = null;
      if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      const i = VIEW_TABS.findIndex((t) => t.id === tab);
      const n = VIEW_TABS.length;
      const next = (i + (dx < 0 ? 1 : -1) + n) % n;
      swipedRef.current = true;
      setTab(VIEW_TABS[next].id);
    },
    onPointerCancel: () => {
      startRef.current = null;
    },
    // 폴더 그림을 끌면 브라우저 그림 끌기가 시작돼 밀기가 끊기므로 막는다
    onDragStart: (e: React.DragEvent) => e.preventDefault(),
    onClickCapture: (e: React.MouseEvent) => {
      if (swipedRef.current) {
        e.preventDefault();
        e.stopPropagation();
        swipedRef.current = false;
      }
    },
  };
}

/**
 * 폴더 탭 (시험안 2026-12-26, 오너 참고 이미지 형식): 고른 탭은 아이콘+이름이 든 흰 탭으로 솟아 아래 흰 패널과 이어지고,
 * 나머지는 종이색 동그란 아이콘 칩. 탭 양옆 아래 모서리는 안쪽으로 둥글게 파서(오목 어깨) 패널에 녹아든다.
 * 색·글자는 디자인 시스템 그대로 (card·paper·link·ink-3, heading/section).
 */
function ViewTabs({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  return (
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
        onChange(VIEW_TABS[next].id);
        tabRefs.current[next]?.focus();
      }}
      className="flex min-w-0 items-end gap-2"
    >
      {VIEW_TABS.map((t, i) => {
        const on = tab === t.id;
        const Icon = t.icon;
        return (
          <button
            key={t.id}
            ref={(el) => {
              tabRefs.current[i] = el;
            }}
            type="button"
            role="tab"
            aria-selected={on}
            aria-label={on ? undefined : t.label}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(t.id)}
            className={cn(
              "relative flex shrink-0 items-center justify-center",
              on
                ? "folder-tab-on h-12 gap-1.5 rounded-t-[16px] bg-card px-4 t-label-md font-bold text-link"
                : "mb-2 size-11 rounded-full bg-card/60 text-ink-3 shadow-default active:bg-surface",
            )}
          >
            <Icon aria-hidden size={on ? 16 : 18} strokeWidth={2} className="shrink-0" />
            {on && t.label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * 폴더 결과 카드 (Figma 22 폴더 결과 SLOT_Section): 흰 바탕·안쪽 16, 제목 줄(마커 + 18 제목 · 오른쪽 코발트 종류/날짜).
 * 흐름 저장(사건·요약·단계)은 제목 아래 흐름 설명 (오너 요청 2026-12-26), 메모가 있을 때만 '메모 내용' 한 줄.
 */
function ScrapCard({ scrap, changed }: { scrap: Scrap; changed: boolean }) {
  const date = itemDate(scrap) ?? savedDate(scrap);
  return (
    <Link href={`/library/${scrap.id}`} className="flex w-full flex-col gap-3 rounded-md bg-card p-4 text-left active:bg-surface">
      <span className="flex w-full items-start justify-between gap-3">
        <span className="flex min-w-0 items-start gap-3">
          <span aria-hidden className="mt-3 block h-1 w-6 shrink-0 bg-link" />
          <span className="min-w-0 t-heading-xs text-ink">{scrap.title}</span>
        </span>
        <span className="shrink-0 pt-1 t-label-sm text-link">
          {kindText(scrap)}
          {date && ` / ${date}`}
        </span>
      </span>
      {scrap.kind !== "article" && scrap.body && <span className="line-clamp-2 t-body-sm text-ink-2">{scrap.body}</span>}
      {/* 폴더 이름은 빼고, 메모가 있을 때만 '메모 내용' 한 줄 (오너 요청 2026-12-26) */}
      {(scrap.memo.trim() || changed) && (
        <span className="line-clamp-1 t-label-md text-ink-2">
          {scrap.memo.trim() && (
            <>
              <span className="font-bold text-ink">메모</span> {scrap.memo.trim()}
            </>
          )}
          {changed && <span className={cn("font-bold text-ink", scrap.memo.trim() && "ml-2")}>{scrap.memo.trim() ? "· " : ""}바뀜</span>}
        </span>
      )}
    </Link>
  );
}

function LibraryBody({ scraps, folders, eventStates }: { scraps: Scrap[]; folders: Folder[]; eventStates: EventStates }) {
  // null 이면 폴더 격자, 값이 있으면 그 폴더의 자료 목록
  const [open, setOpen] = useState<FolderFilter | null>(null);
  const [tab, setTab] = useState<Tab>("all");
  const swipe = useSwipeTabs(tab, setTab);
  const [view, setView] = useState<ViewOption>("all");
  // 폴더 안 거르기·정렬. 격자의 보기 드롭다운(최신순·오래된 저장순)도 저장 정렬로 이어진다
  const [sort, setSort] = useState<SortOption>("saved-desc");
  const [memoOnly, setMemoOnly] = useState(false);
  const [query, setQuery] = useState("");
  const [sheet, setSheet] = useState<null | "create" | "rename" | "delete">(null);
  // 폴더 편집: ⋯ 메뉴에서 고르면 격자에서 바꿀 폴더를 고른다 (이름 바꾸기 → 아래 시트, 삭제하기 → 폴더 왼쪽 위 − 표시)
  const [editMode, setEditMode] = useState<null | "rename" | "delete">(null);
  // 화면을 떠나도 Next 가 상태를 남겨 두므로(Activity), 떠날 때 편집을 끝낸다
  useLayoutEffect(() => () => setEditMode(null), []);
  // 이름 바꾸기·삭제할 폴더
  const [target, setTarget] = useState<string | null>(null);
  const [folderName, setFolderName] = useState("");
  /** 새 폴더 종류: 기사·흐름 폴더 탭이면 그 탭 종류, 모든 폴더 탭이면 시트에서 고른다 */
  const [newKind, setNewKind] = useState<FolderKind>("article");
  const tabKind: FolderKind | null = tab === "article" ? "article" : tab === "event" ? "flow" : null;

  const q = normalizeQuery(query);
  const ofKind = (s: Scrap) => tab === "all" || (tab === "article") === (s.kind === "article");
  const inOpen = (s: Scrap) =>
    open === null || open === "all" ? true : open === "none" ? s.folderId === null : s.folderId === open;
  const shown = scraps
    .filter(inOpen)
    .filter(ofKind)
    .filter((s) => !memoOnly || s.memo.trim().length > 0)
    .filter((s) => !q || [s.title, s.body, s.meta, s.memo].join(" ").toLowerCase().includes(q))
    .sort((a, b) => compareScraps(a, b, sort));
  const openFolder = folders.find((f) => f.id === open);
  const openTitle = open === "none" ? DEFAULT_FOLDER : openFolder ? `${openFolder.name} 폴더` : "모든 자료";
  const targetFolder = folders.find((f) => f.id === target) ?? null;
  const inTarget = scraps.filter((s) => s.folderId === targetFolder?.id).length;
  // 기사·흐름 폴더 탭에서는 그 종류 폴더만 보인다 (예전 종류 없는 폴더는 그 종류 자료가 들었을 때)
  const gridFolders = folders.filter((f) => tabKind === null || folderIsKind(f, tabKind, scraps));
  const defaultCount = scraps.filter((s) => s.folderId === null && ofKind(s)).length;
  const empty = scraps.length === 0;
  const listing = open !== null || q.length > 0;
  // 지금 탭에 이름을 바꾸거나 지울 폴더가 없을 때의 안내 (있으면 null)
  const noFolderText =
    gridFolders.length > 0 ? null : folders.length > 0 ? "이 탭에는 내가 만든 폴더가 없어요." : "내가 만든 폴더가 없어요.";
  const tabRow = useRef<HTMLDivElement>(null);

  // 누른 메뉴 항목·폴더가 사라지므로 화면을 먼저 바꾼 뒤 그 자리의 완료·⋯ 버튼(없으면 고른 탭)으로 포커스를 옮긴다
  function updateThenFocus(update: () => void) {
    flushSync(update);
    const row = tabRow.current;
    (row?.querySelector<HTMLElement>("[data-folder-manage]") ?? row?.querySelector<HTMLElement>("[aria-selected=true]"))?.focus();
  }

  function removeTarget(scrapsToo: "delete" | "keep") {
    updateThenFocus(() => {
      if (targetFolder) deleteFolder(targetFolder.id, scrapsToo);
      setOpen(null);
      setSheet(null);
      // 마지막 폴더를 지우면 더 고를 게 없으니 편집을 끝낸다
      if (folders.length <= 1) setEditMode(null);
    });
  }

  function openCreate() {
    setFolderName("");
    setNewKind(tabKind ?? "article");
    setSheet("create");
  }

  const searchBox = (
    <form role="search" onSubmit={(e) => e.preventDefault()} className="flex h-[52px] w-full items-center gap-3 paper-well px-4">
      <label htmlFor="library-q" className="sr-only">
        스크랩과 메모 검색
      </label>
      <input
        id="library-q"
        type="search"
        autoComplete="off"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="스크랩과 메모 검색"
        className="h-full min-w-0 flex-1 bg-transparent t-label-lg outline-none focus-visible:outline-none placeholder:text-ink-3"
      />
      <button type="submit" aria-label="검색" className="touch-48 shrink-0 text-ink">
        <Search aria-hidden size={24} strokeWidth={2} />
      </button>
    </form>
  );

  return (
    <>
      <header className="app-header torn-top">
        <h1 className={headerTitleSlotClass}>
          <span className="min-w-0 truncate t-page">보관함</span>
        </h1>
      </header>

      {listing ? (
        // 22 폴더 결과: 검색·구분선 → 32 → 제목(폴더 이름 + 연필) → 32 → 카드(사이 16)
        <main className="flex flex-1 flex-col gap-8 px-5 pt-6 pb-[84px]">
          <div className="flex flex-col gap-4">
            {searchBox}
            <Rule />
          </div>
          {/* 제목 → 카드 16 (오너 요청 2026-12-26, 32 에서 줄임) */}
          <div className="flex flex-col gap-4">
            <TitleText aside={!q && <FolderListMenu memoOnly={memoOnly} onMemoOnly={setMemoOnly} sort={sort} onSort={setSort} />}>
              {/* 폴더 이름 앞 뒤로 가기(Lucide chevron-left 24): 폴더 목록으로 (오너 요청 2026-12-26, 오른쪽 '폴더 목록' 링크 대신) */}
              <span className="inline-flex items-center gap-0.5">
                <button
                  type="button"
                  aria-label="폴더 목록으로"
                  onClick={() => {
                    setOpen(null);
                    setQuery("");
                  }}
                  className="touch-48 -ml-1 flex size-6 shrink-0 items-center justify-center rounded-md text-ink active:text-action-pressed"
                >
                  <ChevronLeft aria-hidden size={24} strokeWidth={2} />
                </button>
              {q ? (
                "검색 결과"
              ) : (
                <span className="inline-flex items-center gap-1">
                  {openTitle}
                  {/* 내가 만든 폴더는 이름 옆 작은 연필(Lucide pencil)로 이름 바꾸기 (오너 요청 2026-12-24: 아래 수정하기 버튼 대신) */}
                  {openFolder && (
                    <button
                      type="button"
                      aria-label={`${openFolder.name} 폴더 이름 바꾸기`}
                      onClick={() => {
                        setTarget(openFolder.id);
                        setFolderName(openFolder.name);
                        setSheet("rename");
                      }}
                      className="touch-48 flex size-6 shrink-0 items-center justify-center text-ink-3 active:text-ink"
                    >
                      <Pencil aria-hidden size={14} strokeWidth={2} />
                    </button>
                  )}
                </span>
              )}
              </span>
            </TitleText>
            {shown.length === 0 ? (
              <p className="rounded-md bg-card p-4 t-body-sm text-ink-2">
                {q ? "결과가 없어요." : memoOnly ? "메모를 남긴 자료가 없어요." : "여기에 담은 자료가 없어요."}
              </p>
            ) : (
              <ul className="flex flex-col gap-4">
                {shown.map((s) => {
                  const state = s.eventId ? eventStates[s.eventId] : undefined;
                  const changed = s.eventId !== null && (state === undefined || state.status !== "published");
                  return (
                    <li key={s.id}>
                      <ScrapCard scrap={s} changed={changed} />
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </main>
      ) : (
        // 22 보관함 / 22-A 빈 보관함: 내용물 직계 간격 64
        <main className="flex flex-1 flex-col gap-8 px-5 pt-6 pb-[84px]">
          <div className="flex flex-col gap-4">
            {searchBox}
            <Rule />
            {empty && <TitleText as="p">아직 저장한 자료가 없어요</TitleText>}
          </div>
          {/* 시험안 (2026-12-26): 폴더 탭이 흰 패널과 이어지고, 패널 오른쪽 위에 보기 거르기 버튼 */}
          <div className="flex flex-col">
            <div ref={tabRow} className="flex items-end justify-between gap-2">
              <ViewTabs tab={tab} onChange={setTab} />
              {/* 폴더 관리(예전 '수정하기' 버튼): 탭 줄 오른쪽 끝 ⋯ (Lucide ellipsis, #73777D) */}
              {/* 자료가 없어도 빈 폴더가 남아 있으면 관리할 수 있고, 편집 중에는 완료가 늘 보인다 */}
              {(!empty || folders.length > 0 || editMode) &&
                (editMode ? (
                  <button
                    type="button"
                    data-folder-manage
                    onClick={() => updateThenFocus(() => setEditMode(null))}
                    className="touch-48 mb-3 flex h-8 shrink-0 items-center px-1 t-label-md font-bold text-link active:text-link-pressed"
                  >
                    완료
                  </button>
                ) : (
                  <FolderManageMenu onPick={(m) => updateThenFocus(() => setEditMode(m))} disabledText={noFolderText} />
                ))}
            </div>
          {/* 폴더 패널을 옆으로 밀면 다음·이전 폴더 탭(모든 폴더 ↔ 기사 폴더 ↔ 흐름 폴더)으로 넘어간다 (오너 요청 2026-12-25) */}
          <div
            {...swipe}
            className={cn("touch-pan-y rounded-md bg-card p-4 pt-5 shadow-default select-none", tab === "all" && "rounded-tl-none")}
          >
            {/* 자료 수는 빼고(오너 요청 2026-12-26) 거르기 버튼만 오른쪽 위에 */}
            <div className="-mt-1 mb-3 flex items-center justify-end gap-3">
              {editMode && (
                <p role="status" className="mr-auto t-meta text-ink-2">
                  {noFolderText ?? (editMode === "rename" ? "이름을 바꿀 폴더를 골라 주세요" : "삭제할 폴더를 골라 주세요")}
                </p>
              )}
              <ViewDropdown
                value={view}
                onChange={(v) => {
                  setView(v);
                  setSort(v === "oldest" ? "saved-asc" : "saved-desc");
                }}
                compact
              />
            </div>
            <ul className="grid grid-cols-[repeat(auto-fill,71px)] justify-between gap-y-6" aria-label="폴더">
              {!empty && (
                <li>
                  <FolderTile name="모든 자료" tone="dark" label={`모든 자료 ${scraps.filter(ofKind).length}건`} onClick={() => setOpen("all")} disabled={!!editMode} />
                </li>
              )}
              {gridFolders.map((f) => (
                <li key={f.id}>
                  <FolderTile
                    name={f.name}
                    label={
                      editMode === "delete"
                        ? `${f.name} 폴더 삭제`
                        : editMode === "rename"
                          ? `${f.name} 폴더 이름 바꾸기`
                          : `${f.name} 폴더 ${scraps.filter((s) => s.folderId === f.id && ofKind(s)).length}건`
                    }
                    badge={editMode ?? undefined}
                    onClick={() => {
                      if (!editMode) return setOpen(f.id);
                      setTarget(f.id);
                      if (editMode === "rename") setFolderName(f.name);
                      setSheet(editMode);
                    }}
                  />
                </li>
              ))}
              {!empty && (tab === "all" || defaultCount > 0) && (
                <li>
                  <FolderTile name={DEFAULT_FOLDER} label={`${DEFAULT_FOLDER} ${defaultCount}건`} onClick={() => setOpen("none")} disabled={!!editMode} />
                </li>
              )}
              <li>
                <FolderTile name="" tone="add" label="새 폴더 만들기" onClick={openCreate} disabled={!!editMode} />
              </li>
            </ul>
          </div>
          </div>
          {empty ? (
            <div className="flex flex-col gap-4">
              <ButtonLink href="/timeline" variant="outline">
                관심 산업 홈으로 가기
              </ButtonLink>
              <ButtonLink href="/articles">전체 기사 보기</ButtonLink>
            </div>
          ) : null}
        </main>
      )}


      <BottomSheet
        open={sheet === "create" || sheet === "rename"}
        onClose={() => setSheet(null)}
        title={sheet === "rename" ? "폴더 이름 바꾸기" : "새 폴더"}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (sheet === "create") createFolder(folderName, tabKind ?? newKind);
            else if (targetFolder) renameFolder(targetFolder.id, folderName);
            setSheet(null);
          }}
          className="flex flex-col gap-3"
        >
          {/* 모든 폴더 탭에서 만들 때만 종류를 고른다. 기사·흐름 폴더 탭에서는 그 탭 종류로 만든다 */}
          {sheet === "create" && tabKind === null && (
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 t-label-sm text-ink-2">폴더 종류</legend>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ["article", "기사 폴더"],
                    ["flow", "흐름 폴더"],
                  ] as const
                ).map(([k, text]) => (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={newKind === k}
                    onClick={() => setNewKind(k)}
                    className={cn(
                      "h-[46px] rounded-sm t-label-md",
                      newKind === k ? "bg-inverse text-paper" : "bg-paper text-ink active:bg-surface",
                    )}
                  >
                    {text}
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          {sheet === "create" && tabKind !== null && (
            <p className="t-body-sm text-ink-2">{tabKind === "article" ? "기사 폴더" : "흐름 폴더"}로 만들어요.</p>
          )}
          <label className="t-label-sm text-ink-2" htmlFor="folder-name">
            폴더 이름 (30자까지)
          </label>
          <input
            id="folder-name"
            value={folderName}
            maxLength={30}
            onChange={(e) => setFolderName(e.target.value)}
            placeholder="예: 자율주행 PM 면접"
            autoComplete="off"
            className="h-[52px] rounded-md bg-paper px-4 t-body-md outline-none focus-visible:ring-2 focus-visible:ring-ink"
          />
          <button type="submit" disabled={!folderName.trim()} className={buttonClass("primary")}>
            저장
          </button>
        </form>
      </BottomSheet>

      {/* 24 폴더 삭제 확인 (SHEET_Bottom 1478:14295): 제목 20 → 12 → 설명 → 16 → 버튼(사이 12) CTA·프라이머리·텍스트 */}
      <BottomSheet
        open={sheet === "delete"}
        onClose={() => setSheet(null)}
        title={inTarget ? "폴더 안의 자료는 어떻게 할까요?" : "이 폴더를 삭제할까요?"}
      >
        <p className="-mt-1 t-body-sm text-ink-2">
          {inTarget
            ? `‘${targetFolder?.name ?? ""}’ 폴더에 스크랩 ${inTarget}건이 남아 있어요.`
            : `‘${targetFolder?.name ?? ""}’ 폴더는 비어 있어요.`}
        </p>
        <div className="mt-4 flex flex-col gap-3">
          {inTarget > 0 ? (
            <>
              <button
                type="button"
                onClick={() => removeTarget("delete")}
                className={buttonClass("danger")}
              >
                폴더와 스크랩 모두 삭제
              </button>
              <button
                type="button"
                onClick={() => removeTarget("keep")}
                className={buttonClass("primary")}
              >
                스크랩 유지하고 폴더만 삭제
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => removeTarget("keep")}
              className={buttonClass("primary")}
            >
              폴더 삭제
            </button>
          )}
          <button type="button" onClick={() => setSheet(null)} className={buttonClass("text")}>
            취소
          </button>
        </div>
      </BottomSheet>
    </>
  );
}

/**
 * 폴더 관리 ⋯ 메뉴 (Lucide ellipsis, #73777D, 오너 요청 2026-12-26): 이름 바꾸기(pencil) · 삭제하기(trash-2) 드롭다운.
 * 고르면 격자가 편집 상태가 되고, 바꿀 수 있는 내 폴더에 표시가 붙는다. 바깥 누르기·Esc·Tab 으로 닫는다.
 */
function FolderManageMenu({
  onPick,
  disabledText,
}: {
  onPick: (m: "rename" | "delete") => void;
  /** 고를 폴더가 없을 때의 안내. 있으면 메뉴 항목을 끈다 */
  disabledText: string | null;
}) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    menu.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus();
    function onDown(e: PointerEvent) {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);
  const items = [
    { id: "rename" as const, label: "이름 바꾸기", icon: Pencil },
    { id: "delete" as const, label: "삭제하기", icon: Trash2 },
  ];
  return (
    <div
      ref={wrap}
      className="relative mb-3 shrink-0"
      onKeyDown={(e) => {
        if (!open) return;
        if (e.key === "Tab") return setOpen(false);
        if (e.key === "Escape") {
          e.preventDefault();
          setOpen(false);
          button.current?.focus();
          return;
        }
        if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
        e.preventDefault();
        const list = [...(menu.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? [])];
        const i = list.findIndex((el) => el === document.activeElement);
        list[(i + (e.key === "ArrowDown" ? 1 : -1) + list.length) % list.length]?.focus();
      }}
    >
      <button
        ref={button}
        type="button"
        data-folder-manage
        aria-label="폴더 관리"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="touch-48 flex size-8 items-center justify-center rounded-md text-[#73777D] active:bg-surface"
      >
        <Ellipsis aria-hidden size={24} strokeWidth={2} />
      </button>
      {open && (
        <div ref={menu} role="menu" aria-label="폴더 관리" className="absolute top-full right-0 z-20 mt-2 w-40 overflow-hidden rounded-md bg-card py-1 shadow-default">
          {items.map((it) => (
            <button
              key={it.id}
              type="button"
              role="menuitem"
              tabIndex={-1}
              disabled={disabledText !== null}
              onClick={() => {
                setOpen(false);
                onPick(it.id);
              }}
              className={cn(
                "flex h-12 w-full items-center gap-2 px-4 text-left t-label-md active:bg-surface disabled:text-ink-3 focus-visible:-outline-offset-2!",
                it.id === "delete" ? "text-negative" : "text-ink",
              )}
            >
              <it.icon aria-hidden size={18} strokeWidth={2} className="shrink-0" />
              {it.label}
            </button>
          ))}
          {disabledText && <p className="px-4 pb-2 t-meta text-ink-2">{disabledText}</p>}
        </div>
      )}
    </div>
  );
}
