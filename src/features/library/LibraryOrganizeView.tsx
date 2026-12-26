"use client";

import { ChevronLeft } from "lucide-react";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ButtonLink, SectionTitle, TitleText, buttonClass } from "@/components/ui";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { PageLoading } from "@/components/layout/PageLoading";
import { useSession } from "@/store/session";
import { SCRAP_KIND_TEXT, createFolder, folderAccepts, folderKindOf, moveScrap, useLibrary, type Folder, type Scrap, type ScrapKind } from "@/store/library";
import { DEFAULT_FOLDER, FolderTile } from "./LibraryView";
import { headerTitleSlotClass } from "@/components/layout/TopBar";

/** 'OO를 저장할 폴더 위치를 정해주세요' 의 목적격 조사 */
const OBJECT_TEXT: Record<ScrapKind, string> = {
  event: "사건을",
  summary: "사건 요약을",
  step: "타임라인 단계를",
  article: "기사를",
};

function Header() {
  const router = useRouter();
  return (
    <header className="app-header torn-top">
      <div className="flex min-w-0 items-center gap-3">
        {/* Figma BTN_Back: 이전 화면으로 (바로 열었으면 보관함으로) */}
        <button
          type="button"
          aria-label="뒤로 가기"
          onClick={() => (window.history.length > 1 ? router.back() : router.push("/library"))}
          className="touch-48 flex size-6 shrink-0 items-center justify-center text-ink active:text-action-pressed"
        >
          <ChevronLeft aria-hidden size={24} strokeWidth={2} />
        </button>
        <h1 className={headerTitleSlotClass}>
          <span className="min-w-0 truncate t-page">폴더·메모 정리</span>
        </h1>
      </div>
    </header>
  );
}

/**
 * 21-A 선택 정리 (Figma 2063:9764): 방금 스크랩한 자료를 어느 폴더에 둘지 정한다.
 * 안내 제목 → 저장할 자료 카드(원문 링크) → 폴더 격자(고른 폴더 진한 색, + 새 폴더) → 변경사항 적용 / 정리하지 않고 닫기.
 * 메모는 23 저장 자료 상세에서 쓴다.
 */
export function LibraryOrganizeView({ id }: { id: string }) {
  const session = useSession();
  const library = useLibrary();
  if (session === undefined || library === undefined) return <PageLoading />;
  const scrap = session?.mode === "member" ? library.scraps.find((s) => s.id === id) : undefined;
  if (!scrap) {
    return (
      <>
        <Header />
        <main className="flex flex-1 flex-col px-5 pt-6">
          <SectionTitle as="p">{session?.mode === "member" ? "이 자료를 찾지 못했어요." : "보관함은 로그인하면 볼 수 있어요."}</SectionTitle>
          <ButtonLink href={session?.mode === "member" ? "/library" : "/login"} className="mt-8">
            {session?.mode === "member" ? "보관함으로" : "로그인하기"}
          </ButtonLink>
        </main>
      </>
    );
  }
  // 이 자료 종류(기사/흐름) 폴더만 고를 수 있다. 이미 들어 있는 폴더는 종류가 달라도 보인다
  const fk = folderKindOf(scrap.kind);
  const folders = library.folders.filter(
    (f) => f.id === scrap.folderId || folderAccepts(f, fk, library.scraps.filter((s) => s.id !== scrap.id)),
  );
  return <Organize key={scrap.id} scrap={scrap} folders={folders} />;
}

function Organize({ scrap, folders }: { scrap: Scrap; folders: Folder[] }) {
  const router = useRouter();
  const [picked, setPicked] = useState<string | null>(scrap.folderId);
  const [creating, setCreating] = useState(false);
  const [folderName, setFolderName] = useState("");
  const kind = SCRAP_KIND_TEXT[scrap.kind];
  const options = [...folders.map((f) => ({ id: f.id as string | null, name: f.name })), { id: null as string | null, name: DEFAULT_FOLDER }];

  // NEWS_Card (476:1523): 흰 바탕·안쪽 16·사이 8, 제목 18, 오른쪽 정렬 '매체 · 날짜 · 원문 링크'
  const cardBody = (
    <>
      <span className="w-full t-heading-xs text-ink">{scrap.title}</span>
      <span className="w-full text-right text-[12px] leading-[22px] text-ink-2">
        {[scrap.meta, scrap.url ? "원문 링크" : null].filter(Boolean).join(" · ")}
        {scrap.url && <span className="sr-only"> (새 창)</span>}
      </span>
    </>
  );
  const cardClass = "flex w-full flex-col items-start gap-2 bg-card p-4 text-left shadow-default";

  return (
    <>
      <Header />
      <main className="flex flex-1 flex-col gap-8 px-5 pt-6 pb-[84px]">
        <TitleText as="p">{OBJECT_TEXT[scrap.kind]} 저장할 폴더 위치를 정해주세요</TitleText>

        <section aria-labelledby="organize-item" className="flex flex-col gap-8">
          <SectionTitle id="organize-item">저장할 {kind}</SectionTitle>
          {scrap.url ? (
            <a href={scrap.url} target="_blank" rel="noopener noreferrer" className={`${cardClass} active:bg-surface`}>
              {cardBody}
            </a>
          ) : (
            <div className={cardClass}>{cardBody}</div>
          )}
        </section>

        <section aria-labelledby="organize-folder" className="flex flex-col gap-8">
          <SectionTitle id="organize-folder">{kind} 폴더</SectionTitle>
          <div className="rounded-md bg-card p-4 shadow-default">
            <ul className="grid grid-cols-[repeat(auto-fill,71px)] justify-between gap-y-6" aria-label="폴더 고르기">
              {options.map((o) => {
                const on = picked === o.id;
                return (
                  <li key={o.id ?? "default"}>
                    <FolderTile name={o.name} tone={on ? "dark" : "default"} label={o.name} pressed={on} onClick={() => setPicked(o.id)} />
                  </li>
                );
              })}
              <li>
                <FolderTile
                  name=""
                  tone="add"
                  label="새 폴더 만들기"
                  onClick={() => {
                    setFolderName("");
                    setCreating(true);
                  }}
                />
              </li>
            </ul>
          </div>
        </section>

        {/* Figma: 빈 소제목 자리(26) → 32 → 버튼(사이 12) */}
        <div className="flex flex-col gap-3 pt-14">
          <button
            type="button"
            onClick={() => {
              if (picked !== scrap.folderId) moveScrap(scrap.id, picked);
              // 적용하면 23 저장 자료 상세로 (이어서 메모를 쓸 수 있다)
              router.replace(`/library/${scrap.id}`);
            }}
            className={buttonClass("primary")}
          >
            변경사항 적용
          </button>
          <Link href="/library" className={buttonClass("text")}>
            정리하지 않고 닫기
          </Link>
        </div>
      </main>

      <BottomSheet open={creating} onClose={() => setCreating(false)} title="새 폴더">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = createFolder(folderName, folderKindOf(scrap.kind));
            if (f) setPicked(f.id);
            setCreating(false);
          }}
          className="flex flex-col gap-3"
        >
          <label className="t-label-sm text-ink-2" htmlFor="organize-folder-name">
            폴더 이름 (30자까지)
          </label>
          <input
            id="organize-folder-name"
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
    </>
  );
}
