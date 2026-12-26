"use client";

import { ChevronLeft, Search } from "lucide-react";
import { TitleText } from "@/components/ui";
import { useLayoutEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { darkButtonClass, StickyActions } from "@/components/wf";
import { afterOnboardingHref } from "@/lib/home";
import { cn } from "@/lib/utils";
import { readPrefs, savePrefs, usePrefs, type Subscription } from "@/store/prefs";
import { useSession } from "@/store/session";
import { PageLoading } from "@/components/layout/PageLoading";
import type { Industry } from "@/types/domain";
import { Mole } from "@/components/ui/Mole";
import { headerTitleSlotClass } from "@/components/layout/TopBar";

/** 산업 고르기 한 쪽에 보이는 칩 수 (Figma PICKER_Industry 3×3) */
const PAGE_SIZE = 9;

/** 20 관심 산업 설정 (Figma 2063:9673): 산업 검색, 3열 칩 여러 개 선택(9개씩 쪽 나눔). 저장하면 관심 산업 홈(08) */
export function OnboardingView({ industries }: { industries: Industry[] }) {
  const session = useSession();
  // 저장소 값을 읽을 수 있게 된 뒤(하이드레이션 후)에 폼을 그린다
  if (session === undefined) return <PageLoading />;
  return <OnboardingForm industries={industries} guest={session?.mode !== "member"} />;
}

function OnboardingForm({ industries, guest }: { industries: Industry[]; guest: boolean }) {
  const router = useRouter();
  // 고치기 전에는 저장된 설정을 그대로 보여 준다. 이제 없는 산업(예전 분류)은 뺀다
  const prefs = usePrefs() ?? readPrefs();
  const saved = prefs.subscriptions.filter((s) => industries.some((i) => i.id === s.industryId));
  const [draft, setDraft] = useState<Subscription[] | null>(null);
  const subs = draft ?? saved;
  // 화면을 떠나도 Next 가 상태를 남겨 두므로(Activity) 고치던 목록을 버려, 내 설정에서 해제한 산업이 다음 저장 때 되살아나지 않게 한다
  useLayoutEffect(() => () => setDraft(null), []);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  // 내 설정의 '수정하기'로 들어왔으면 저장만 하고 내 설정으로 돌아간다 (오너 요청 2026-12-26). 같은 화면에서 주소만 바뀌기도 해(하단 산업흐름 탭) 지금 주소를 읽는다
  const fromMy = useSearchParams().get("from") === "my";

  const q = query.trim();
  const shown = q ? industries.filter((i) => i.name.includes(q)) : industries;
  const selected = (id: string) => subs.some((s) => s.industryId === id);

  function toggle(id: string) {
    setDraft((d) => {
      const prev = d ?? saved;
      return prev.some((s) => s.industryId === id)
        ? prev.filter((s) => s.industryId !== id)
        : [...prev, { industryId: id, notifyEnabled: true }];
    });
  }

  function save() {
    const prefs = readPrefs();
    const stillCurrent = subs.some((s) => s.industryId === prefs.currentIndustry);
    // 흐름 데이터가 있는 산업을 먼저 보여준다
    const first =
      subs.find((s) => industries.find((i) => i.id === s.industryId)?.hasFlow)?.industryId ?? subs[0]?.industryId ?? null;
    const current = stillCurrent ? prefs.currentIndustry : first;
    savePrefs({ subscriptions: subs, currentIndustry: current });
    if (fromMy) {
      router.push("/my");
      return;
    }
    // 저장 후 첫 화면은 '산업 흐름'(월별 주요 사건). 흐름이 없는 산업이면 기본(AI)으로 연다
    const withFlow = subs.map((s) => s.industryId).filter((id) => industries.find((i) => i.id === id)?.hasFlow);
    // 로그인 전에 보려던 달과 펼친 상태가 주소에 있으면 이어서 연다
    router.push(afterOnboardingHref(window.location.search, withFlow, current && withFlow.includes(current) ? current : null));
  }

  const pageCount = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const pageIndex = Math.min(page, pageCount - 1);
  const pageItems = shown.slice(pageIndex * PAGE_SIZE, pageIndex * PAGE_SIZE + PAGE_SIZE);

  return (
    <>
      <header className="app-header torn-top">
        <div className="flex min-w-0 items-center gap-3">
          {/* Figma BTN_Back: 이전 화면으로 (바로 열었으면 내 설정으로) */}
          <button
            type="button"
            aria-label="뒤로 가기"
            onClick={() => (window.history.length > 1 ? router.back() : router.push("/my"))}
            className="touch-48 flex size-6 shrink-0 items-center justify-center text-ink active:text-action-pressed"
          >
            <ChevronLeft aria-hidden size={24} strokeWidth={2} />
          </button>
          <h1 className={headerTitleSlotClass}>
          <span className="min-w-0 truncate t-page">관심 산업 설정</span>
        </h1>
        </div>
      </header>
      <main className="flex flex-1 flex-col px-5 pt-6">
        {/* Figma 2199:30313 20: TITLE_Text(24, 마커 없음) → 28 → 검색창 → 16 → 산업 고르기 패널 */}
        <section aria-labelledby="pick-title" className="flex flex-col gap-7">
          <div>
            <TitleText as="h2" id="pick-title">관심 산업을 골라주세요</TitleText>
            {guest && <p className="mt-3 t-body-sm text-ink-2">둘러보기 중에는 브라우저를 닫으면 선택이 사라져요.</p>}
          </div>
          <div className="flex flex-col gap-4">
            <form
              role="search"
              onSubmit={(e) => e.preventDefault()}
              className="flex h-[52px] items-center gap-3 paper-well px-4"
            >
              <label htmlFor="industry-q" className="sr-only">
                산업 검색
              </label>
              <input
                id="industry-q"
                type="search"
                autoComplete="off"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(0);
                }}
                placeholder="검색하기"
                className="h-full min-w-0 flex-1 bg-transparent t-label-lg outline-none focus-visible:outline-none placeholder:text-ink-3"
              />
              <button type="submit" aria-label="검색" className="touch-48 shrink-0 text-ink">
                <Search aria-hidden size={24} strokeWidth={2} />
              </button>
            </form>

            {shown.length === 0 ? (
              <p className="rounded-md bg-card p-4 t-body-sm text-ink-2 shadow-default">‘{q}’에 맞는 산업이 없어요.</p>
            ) : (
              // PICKER_Industry (476:964): 흰 패널(좌우·위 12, 아래 16), 3열 칩(사이 12), 아래 24 에 쪽 표시
              <div className="flex flex-col items-center gap-6 rounded-md bg-card px-3 pt-3 pb-4 shadow-default">
                <ul className="grid w-full grid-cols-3 gap-3" aria-label="산업">
                  {pageItems.map((i) => {
                    const on = selected(i.id);
                    return (
                      <li key={i.id}>
                        <button
                          type="button"
                          aria-pressed={on}
                          onClick={() => toggle(i.id)}
                          className={cn(
                            "touch-48 flex h-[46px] w-full flex-col items-center justify-center rounded-sm px-1",
                            on ? "bg-inverse t-label-md text-paper active:bg-action-pressed" : "bg-paper t-body-sm text-ink active:bg-surface",
                          )}
                        >
                          <span className="leading-[20px]">
                            {on && <span aria-hidden>✓&nbsp;</span>}
                            {i.name}
                          </span>
                          {!i.hasFlow && (
                            <span className={cn("t-meta leading-[14px] font-normal", on ? "text-paper" : "text-ink-2")}>준비 중</span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {/* PAGINATION: 지금 쪽은 24×4 막대, 나머지는 4px 점 */}
                <div className="flex items-center gap-2" role="group" aria-label="산업 쪽">
                  {Array.from({ length: pageCount }, (_, n) => (
                    <button
                      key={n}
                      type="button"
                      aria-label={`${n + 1}쪽`}
                      aria-current={n === pageIndex}
                      disabled={pageCount === 1}
                      onClick={() => setPage(n)}
                      className="touch-48 flex h-1 items-center justify-center"
                    >
                      <span aria-hidden className={cn("block h-1 rounded-full bg-ink", n === pageIndex ? "w-6" : "w-1")} />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
        {/* Figma 20: 산업 칸 아래 오른쪽에서 전구 든 두더지 (Figma 2199:30313: 97px, 패널 아래 끝에 걸친다) */}
        <div className="relative z-[1] -mt-5 flex justify-end">
          <Mole pose="idea" height={97} />
        </div>

        <StickyActions>
          <button type="button" onClick={save} disabled={subs.length === 0} className={cn(darkButtonClass, "disabled:opacity-40")}>
            {fromMy ? "저장하기" : "저장하고 산업흐름 보기"}
          </button>
        </StickyActions>
      </main>
    </>
  );
}
