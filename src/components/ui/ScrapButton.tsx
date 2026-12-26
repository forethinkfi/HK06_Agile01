"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bookmark } from "lucide-react";
import { DEFAULT_FOLDER, FolderTile } from "@/features/library/LibraryView";
import { buttonClass } from "@/components/ui";
import { cn } from "@/lib/utils";
import { useSession } from "@/store/session";
import {
  createFolder,
  folderAccepts,
  folderKindOf,
  type FolderKind,
  moveScrap,
  readLibrary,
  removeScrap,
  toggleScrap,
  useLibrary,
  SCRAP_KIND_TEXT,
  type ScrapContent,
} from "@/store/library";
import { openScrapLogin } from "./FlowLogin";

/**
 * 스크랩 버튼. 누르면 북마크 아래로 '어느 폴더에 저장할까요?' 드롭다운이 먼저 열린다 (오너 요청 2026-12-24).
 *   기본 보관함 + 내 폴더 + 맨 끝 '+'(새 폴더) 그림 줄에서 고르면(고른 폴더는 진한 색) '이 폴더에 저장하기'로 저장한다.
 * - 이미 저장돼 있으면 누를 때 바로 뺀다.
 * - 로그인하지 않았으면 18-A 로그인 안내. 로그인하면 이 화면에 머문 채 폴더 드롭다운을 연다.
 * - 저장하면 화면 위에 토스트로 무엇을 저장했는지 보여 주고 '취소'(저장 되돌리기)·'폴더'(21-A 선택 정리)를 준다
 *   (오너 요청 2026-12-24: 21 폴더 선택 시트 대신 상단 토스트).
 * 모양은 루시드 북마크 아이콘(저장하면 코발트로 채움). label('스크랩'·'저장')은 스크린 리더 이름과 툴팁에 쓴다.
 */
export function ScrapButton({
  content,
  className,
  label,
}: {
  content: ScrapContent;
  className?: string;
  label?: string;
}) {
  const session = useSession();
  const library = useLibrary();
  const [message, setMessage] = useState("");
  /** 방금 저장한 항목: 화면 위 토스트로 무엇을 저장했는지 보여 주고 취소할 수 있게 한다 */
  const [toast, setToast] = useState<{ id: string; title: string } | null>(null);
  const [picking, setPicking] = useState(false);
  /** 폴더 고르기 창을 닫은 뒤 키보드 포커스를 이 버튼으로 돌려준다 */
  const buttonRef = useRef<HTMLButtonElement>(null);
  const restoreFocus = () => requestAnimationFrame(() => buttonRef.current?.focus());
  const saved = library?.scraps.some((s) => s.key === content.key) ?? false;
  const kindText = SCRAP_KIND_TEXT[content.kind];

  /** 고른 폴더에 저장 (folderId null = 기본 보관함) 하고 토스트를 띄운다 */
  function saveTo(folderId: string | null) {
    setPicking(false);
    restoreFocus();
    if (readLibrary().scraps.some((s) => s.key === content.key)) return;
    toggleScrap(content);
    const id = readLibrary().scraps.find((s) => s.key === content.key)?.id ?? null;
    if (!id) return;
    const moved = folderId ? moveScrap(id, folderId) : false;
    const folderName = moved && folderId ? (readLibrary().folders.find((f) => f.id === folderId)?.name ?? DEFAULT_FOLDER) : DEFAULT_FOLDER;
    setMessage(`${kindText}을(를) ${folderName}에 저장했어요`);
    setToast({ id, title: content.title });
  }

  function onClick() {
    if (session?.mode !== "member") {
      openScrapLogin(() => {
        // 로그인한 뒤 같은 대상이 이미 보관함에 있으면 그대로 둔다
        if (!readLibrary().scraps.some((s) => s.key === content.key)) setPicking(true);
      });
      return;
    }
    if (saved) {
      // 이미 담겨 있으면 다시 누를 때 뺀다
      toggleScrap(content);
      setToast(null);
      setMessage(`${kindText}을(를) 보관함에서 뺐어요`);
      return;
    }
    setPicking(true);
  }

  // v1.15 아이콘: 루시드 북마크 24px. 저장하면 코발트로 채운 북마크. label 은 스크린 리더 이름에 쓴다
  const name = saved ? `${kindText} 스크랩 취소` : `${kindText} ${label ?? "스크랩"}`;

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={onClick}
        aria-pressed={saved}
        aria-haspopup={saved ? undefined : "dialog"}
        aria-label={name}
        title={saved ? "저장됨" : (label ?? "스크랩")}
        className={cn(
          "touch-48 flex size-8 shrink-0 items-center justify-center rounded-md active:bg-surface",
          saved ? "text-link" : "text-ink",
          className,
        )}
      >
        {saved ? (
          <Bookmark aria-hidden size={24} strokeWidth={2} fill="currentColor" />
        ) : (
          <Bookmark aria-hidden size={24} strokeWidth={2} />
        )}
      </button>
      {message && (
        <span role="status" className="sr-only">
          {message}
        </span>
      )}
      {picking && (
        <FolderPicker kind={folderKindOf(content.kind)} onSave={saveTo} onCancel={() => {
            setPicking(false);
            restoreFocus();
          }}
        />
      )}
      {toast && (
        <SavedToast
          key={toast.id}
          title={toast.title}
          savedId={toast.id}
          onClose={() => setToast(null)}
          onUndo={() => {
            removeScrap(toast.id);
            setToast(null);
            setMessage(`${kindText} 저장을 취소했어요`);
          }}
        />
      )}
    </>
  );
}

const TOAST_MS = 5000;

/**
 * 저장 완료 토스트: 앱 폭(393) 위쪽에 흰 막대(모서리 8, 그림자). 코발트 북마크 + '‘제목’(차콜) 보관함에 저장했어요(회색)'
 * 오른쪽 '취소'(코발트, 저장 되돌리기) · '폴더'(차콜, 21-A 선택 정리로). 5초 뒤 사라지고, 키보드 포커스가 토스트 안에 있는 동안은 기다린다.
 * (마우스 올림으로는 기다리지 않는다: 헤더 북마크를 누른 커서가 바로 토스트 밑에 있어 사라지지 않게 되기 때문)
 */
function SavedToast({
  title,
  savedId,
  onClose,
  onUndo,
}: {
  title: string;
  savedId: string;
  onClose: () => void;
  onUndo: () => void;
}) {
  const [hold, setHold] = useState(false);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    if (hold) return;
    const t = window.setTimeout(() => close.current(), TOAST_MS);
    return () => window.clearTimeout(t);
  }, [hold]);

  return (
    <div
      role="status"
      aria-live="polite"
      onFocus={() => setHold(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setHold(false);
      }}
      className="toast-drop fixed inset-x-0 top-[calc(12px+env(safe-area-inset-top))] z-[95] mx-auto flex w-[calc(100%-40px)] max-w-[353px] items-center gap-3 rounded-md bg-card py-3 pr-2 pl-4 text-ink shadow-[0_4px_16px_0_#292d3226]"
    >
      <Bookmark aria-hidden size={20} strokeWidth={2} fill="currentColor" className="shrink-0 text-link" />
      <p className="min-w-0 flex-1 t-label-md">
        <span className="line-clamp-1">‘{title}’</span>
        <span className="t-meta text-ink-2">보관함에 저장했어요</span>
      </p>
      <button type="button" onClick={onUndo} aria-label="저장 취소" className="touch-48 shrink-0 rounded-sm px-2 py-1 t-label-md text-link active:bg-surface">
        취소
      </button>
      <Link
        href={`/library/${savedId}/organize`}
        onClick={onClose}
        aria-label="저장할 폴더 정하기"
        className="touch-48 shrink-0 rounded-sm px-2 py-1 t-label-md text-ink active:bg-surface"
      >
        폴더
      </Link>
    </div>
  );
}

/**
 * 저장 폴더 드롭다운 (오너 시안): 북마크(헤더 오른쪽) 아래로 내려오는 종이색 상자(모서리 8, 안쪽 20, 간격 16).
 * '어느 폴더에 저장할까요?'(heading/small) → 흰 폴더 줄(가로 스크롤, FolderTile 87×60, 고른 폴더는 진한 색)
 * — 기본 보관함 · 내 폴더들 · 맨 끝 '+'(Lucide plus, 누르면 이름 입력 → 새 폴더를 만들고 바로 고름)
 * → 흰 세컨더리 '이 폴더에 저장하기' → 텍스트 '취소'.
 * 모달 dialog 라 AI 요약 팝업 안에서도 위에 뜬다. Esc·바깥 누르기·취소로 닫는다(저장하지 않음).
 */
function FolderPicker({
  kind,
  onSave,
  onCancel,
}: {
  /** 저장하는 자료의 폴더 종류: 기사면 기사 폴더, 사건·요약이면 흐름 폴더만 보이고 새 폴더도 그 종류로 만든다 */
  kind: FolderKind;
  onSave: (folderId: string | null) => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const library = useLibrary();
  // 그 종류 폴더 + 종류 없는 예전 폴더 중 비었거나 같은 종류 자료만 든 폴더
  const folders = (library?.folders ?? []).filter((f) => folderAccepts(f, kind, library?.scraps ?? []));
  const [picked, setPicked] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");

  // 열기만 한다. 닫을 때 close() 를 부르면 onClose → onCancel 이 돌아(개발 모드 이중 실행 포함) 곧바로 사라진다.
  // 화면에서 빠지면 열린 dialog 도 함께 사라지므로 정리는 필요 없다.
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  function addFolder() {
    const f = createFolder(name, kind);
    if (!f) return;
    setPicked(f.id);
    setAdding(false);
    setName("");
  }

  return (
    <dialog
      ref={ref}
      onClose={onCancel}
      onClick={(e) => {
        if (e.target === ref.current) onCancel();
      }}
      aria-labelledby="folder-picker-title"
      className="toast-drop mx-auto mt-[calc(84px+env(safe-area-inset-top))] mb-auto w-[calc(100%-40px)] max-w-[353px] rounded-md bg-paper p-0 text-ink shadow-[0_8px_24px_0_#292d3226] backdrop:bg-ink/20"
    >
      <div className="flex flex-col gap-4 p-5">
        <h2 id="folder-picker-title" className="t-heading-sm">
          어느 폴더에 저장할까요?
        </h2>
        <div className="rounded-md bg-card py-4 pl-4">
          <ul aria-label="폴더" className="flex gap-6 overflow-x-auto pr-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <li className="shrink-0">
              <FolderTile
                name={DEFAULT_FOLDER}
                tone={picked === null ? "dark" : "default"}
                label={DEFAULT_FOLDER}
                pressed={picked === null}
                onClick={() => setPicked(null)}
              />
            </li>
            {folders.map((f) => (
              <li key={f.id} className="shrink-0">
                <FolderTile
                  name={f.name}
                  tone={picked === f.id ? "dark" : "default"}
                  label={f.name}
                  pressed={picked === f.id}
                  onClick={() => setPicked(f.id)}
                />
              </li>
            ))}
            <li className="shrink-0">
              <FolderTile name="" tone="add" label="새 폴더 만들기" pressed={adding} onClick={() => setAdding((v) => !v)} />
            </li>
          </ul>
          {adding && (
            <form
              className="mt-4 flex gap-2 pr-4"
              onSubmit={(e) => {
                e.preventDefault();
                addFolder();
              }}
            >
              <label className="sr-only" htmlFor="new-folder-name">
                새 폴더 이름
              </label>
              <input
                id="new-folder-name"
                autoFocus
                value={name}
                maxLength={30}
                onChange={(e) => setName(e.target.value)}
                placeholder="새 폴더 이름"
                autoComplete="off"
                className="h-11 min-w-0 flex-1 rounded-md bg-paper px-3 t-body-sm text-ink placeholder:text-ink-3"
              />
              <button type="submit" disabled={!name.trim()} className={buttonClass("primary", "md", "shrink-0")}>
                만들기
              </button>
            </form>
          )}
        </div>
        <button type="button" onClick={() => onSave(picked)} className={buttonClass("secondary")}>
          이 폴더에 저장하기
        </button>
        <button type="button" onClick={onCancel} className={buttonClass("text", "md", "self-center")}>
          취소
        </button>
      </div>
    </dialog>
  );
}
