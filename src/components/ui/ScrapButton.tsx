"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSession } from "@/store/session";
import { readLibrary, removeScrap, toggleScrap, useLibrary, SCRAP_KIND_TEXT, type ScrapContent } from "@/store/library";
import { openScrapLogin } from "./FlowLogin";

/** 저장 완료 카드가 떠 있는 시간 */
const SAVED_CARD_MS = 8000;

/**
 * 스크랩 버튼. 누르면 바로 저장한다(이동준 MVP '스크랩은 기사에서 즉시 저장하고 보관함에서 확인').
 * - 로그인하지 않았으면 18-A 로그인 안내. 로그인하면 이 화면에 머문 채 바로 저장한다.
 * - 저장하면 21 '보관함에 저장했어요' 카드(폴더·메모 정리 / 보관함 보기 / 실행 취소)를 탭 바 위에 띄운다.
 * label 이 있으면 글자 버튼('스크랩'·'저장' → '저장됨'), 없으면 북마크 아이콘.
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
  const [savedId, setSavedId] = useState<string | null>(null);
  const saved = library?.scraps.some((s) => s.key === content.key) ?? false;
  const kindText = SCRAP_KIND_TEXT[content.kind];

  useEffect(() => {
    if (!savedId) return;
    const t = window.setTimeout(() => setSavedId(null), SAVED_CARD_MS);
    return () => window.clearTimeout(t);
  }, [savedId]);

  function save() {
    // 이미 담겨 있으면 다시 누를 때 뺀다
    const added = toggleScrap(content);
    setMessage(added ? `${kindText}을(를) 보관함에 담았어요` : `${kindText}을(를) 보관함에서 뺐어요`);
    setSavedId(added ? (readLibrary().scraps.find((s) => s.key === content.key)?.id ?? null) : null);
  }

  function onClick() {
    if (session?.mode !== "member") {
      openScrapLogin(() => {
        // 로그인한 뒤 같은 대상이 이미 보관함에 있으면 그대로 둔다
        if (!readLibrary().scraps.some((s) => s.key === content.key)) save();
      });
      return;
    }
    save();
  }

  const button = label ? (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={saved}
      aria-label={saved ? `${kindText} 스크랩 취소` : `${kindText} ${label}`}
      className={cn("touch-48 shrink-0 t-small font-bold active:opacity-60", saved ? "text-ink" : "text-ink-2", className)}
    >
      {saved ? "저장됨" : label}
    </button>
  ) : (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={saved}
      aria-label={saved ? `${kindText} 스크랩 취소` : `${kindText} 스크랩`}
      className={cn(
        "flex size-12 shrink-0 items-center justify-center rounded-md active:bg-neutral-200",
        saved ? "text-ink" : "text-ink-2",
        className,
      )}
    >
      {saved ? <BookmarkCheck aria-hidden size={20} /> : <Bookmark aria-hidden size={20} />}
    </button>
  );

  return (
    <>
      {button}
      {message && (
        <span role="status" className="sr-only">
          {message}
        </span>
      )}
      {savedId && (
        // 21 스크랩 완료: 회색 카드(336×170, 반경 15)를 하단 탭 바 바로 위에
        <div
          role="status"
          className="fixed inset-x-0 above-tabbar z-40 mx-auto w-full max-w-[393px] px-[11px] pb-[22px]"
        >
          <div className="rounded-[15px] bg-surface px-4 pt-5 pb-5">
            <p className="t-card">보관함에 저장했어요</p>
            <p className="mt-[9px] t-small text-ink-2">폴더나 메모는 나중에 추가할 수 있어요.</p>
            <div className="mt-[22px] flex items-center justify-between gap-2">
              <Link href={`/library/${savedId}`} className="touch-48 t-text font-bold active:opacity-60">
                폴더·메모 정리
              </Link>
              <Link href="/library" className="touch-48 t-text font-bold active:opacity-60">
                보관함 보기
              </Link>
              <button
                type="button"
                onClick={() => {
                  removeScrap(savedId);
                  setSavedId(null);
                  setMessage(`${kindText} 저장을 취소했어요`);
                }}
                className="touch-48 t-small font-bold active:opacity-60"
              >
                실행 취소
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
