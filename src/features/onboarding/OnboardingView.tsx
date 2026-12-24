"use client";

import { Search } from "lucide-react";
import { SectionTitle } from "@/components/ui";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { darkButtonClass, StickyActions } from "@/components/wf";
import { afterOnboardingHref } from "@/lib/home";
import { cn } from "@/lib/utils";
import { readPrefs, savePrefs, type Subscription } from "@/store/prefs";
import { useSession } from "@/store/session";
import { PageLoading } from "@/components/layout/PageLoading";
import type { Industry } from "@/types/domain";
import { Mole } from "@/components/ui/Mole";

/** 20 관심 산업 설정 (이동준 MVP): 산업 검색, 여러 개 선택(2열 칩), 선택한 산업 목록. 저장하면 관심 산업 홈(08) */
export function OnboardingView({ industries }: { industries: Industry[] }) {
  const session = useSession();
  // 저장소 값을 읽을 수 있게 된 뒤(하이드레이션 후)에 폼을 그린다
  if (session === undefined) return <PageLoading />;
  return <OnboardingForm industries={industries} guest={session?.mode !== "member"} />;
}

function OnboardingForm({ industries, guest }: { industries: Industry[]; guest: boolean }) {
  const router = useRouter();
  // 처음 열 때 저장된 설정을 불러온다
  const [subs, setSubs] = useState<Subscription[]>(() =>
    // 이제 없는 산업(예전 분류)은 뺀다
    readPrefs().subscriptions.filter((s) => industries.some((i) => i.id === s.industryId)),
  );
  const [query, setQuery] = useState("");

  const q = query.trim();
  const shown = q ? industries.filter((i) => i.name.includes(q)) : industries;
  const selected = (id: string) => subs.some((s) => s.industryId === id);

  function toggle(id: string) {
    setSubs((prev) =>
      prev.some((s) => s.industryId === id)
        ? prev.filter((s) => s.industryId !== id)
        : [...prev, { industryId: id, notifyEnabled: true }],
    );
  }

  function save() {
    const prefs = readPrefs();
    const stillCurrent = subs.some((s) => s.industryId === prefs.currentIndustry);
    // 흐름 데이터가 있는 산업을 먼저 보여준다
    const first =
      subs.find((s) => industries.find((i) => i.id === s.industryId)?.hasFlow)?.industryId ?? subs[0]?.industryId ?? null;
    const current = stillCurrent ? prefs.currentIndustry : first;
    savePrefs({ subscriptions: subs, currentIndustry: current });
    // 저장 후 첫 화면은 '산업 흐름'(월별 주요 사건). 흐름이 없는 산업이면 기본(AI)으로 연다
    const withFlow = subs.map((s) => s.industryId).filter((id) => industries.find((i) => i.id === id)?.hasFlow);
    // 로그인 전에 보려던 달과 펼친 상태가 주소에 있으면 이어서 연다
    router.push(afterOnboardingHref(window.location.search, withFlow, current && withFlow.includes(current) ? current : null));
  }

  return (
    <>
      <header className="app-header torn-top">
        <h1 className="t-screen">관심 산업 설정</h1>
      </header>
      <main className="flex flex-1 flex-col px-5 pt-6">
        <SectionTitle as="h2">관심 산업을 골라주세요</SectionTitle>
        <p className="mt-3 t-body-sm text-ink-2">
          {guest ? "둘러보기 중에는 브라우저를 닫으면 선택이 사라져요." : "여러 개를 고를 수 있어요."}
        </p>
        <form
          role="search"
          onSubmit={(e) => e.preventDefault()}
          className="mt-6 flex h-[52px] items-center gap-3 paper-well px-4"
        >
          <label htmlFor="industry-q" className="sr-only">
            산업 검색
          </label>
          <input
            id="industry-q"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="검색하기"
            className="h-full min-w-0 flex-1 bg-transparent t-body-md outline-none focus-visible:outline-none placeholder:text-ink-2"
          />
          <button type="submit" aria-label="검색" className="touch-48 shrink-0 text-ink">
            <Search aria-hidden size={24} strokeWidth={2} />
          </button>
        </form>


        {shown.length === 0 ? (
          <p className="mt-3 rounded-md bg-card p-4 t-body-sm text-ink-2 shadow-default">‘{q}’에 맞는 산업이 없어요.</p>
        ) : (
          // v1.15 관심 산업 선택 그리드: 흰 패널(좌우·위 12, 아래 16) 안에 3열 칩, 칩 사이 12
          <ul className="mt-3 grid grid-cols-3 gap-3 rounded-md bg-card px-3 pt-3 pb-4 shadow-default" aria-label="산업">
            {shown.map((i) => {
              const on = selected(i.id);
              return (
                <li key={i.id}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(i.id)}
                    className={cn(
                      "touch-48 flex min-h-[46px] w-full flex-col items-center justify-center rounded-sm px-1 py-1",
                      on ? "bg-inverse t-label-md text-paper active:bg-action-pressed" : "bg-paper t-body-sm text-ink active:bg-surface",
                    )}
                  >
                    <span>
                      {on && <span aria-hidden>✓&nbsp;</span>}
                      {i.name}
                    </span>
                    {!i.hasFlow && <span className={cn("t-meta font-normal", on ? "text-paper" : "text-ink-2")}>준비 중</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {/* Figma 20: 산업 칸 아래 오른쪽에서 전구 든 두더지 */}
        <div className="relative z-[1] -mt-5 flex justify-end">
          <Mole pose="idea" height={111} />
        </div>

        <section aria-labelledby="picked-title" className="mt-12">
          <SectionTitle id="picked-title" marker={false}>
            선택한 산업
          </SectionTitle>
          {subs.length === 0 ? (
            <p className="mt-6 border-b border-line pb-4 t-text text-ink-2">아직 고른 산업이 없어요.</p>
          ) : (
            <ul className="mt-6">
              {subs.map((sub) => {
                const name = industries.find((i) => i.id === sub.industryId)?.name ?? sub.industryId;
                return (
                  <li key={sub.industryId} className="flex items-center justify-between border-b border-line pb-[19px] [&+li]:pt-4">
                    <span className="t-label-lg">
                      <span aria-hidden>✓&nbsp;</span>
                      {name}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggle(sub.industryId)}
                      aria-label={`${name} 선택 해제`}
                      className="touch-48 t-label-sm text-link active:text-link-pressed"
                    >
                      선택 해제
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <StickyActions>
          <button type="button" onClick={save} disabled={subs.length === 0} className={cn(darkButtonClass, "disabled:opacity-40")}>
            저장하고 관심 산업 홈 보기
          </button>
        </StickyActions>
      </main>
    </>
  );
}
