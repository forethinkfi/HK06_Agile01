"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { darkButtonClass } from "@/components/wf";
import { cn } from "@/lib/utils";
import { readPrefs, savePrefs, type Subscription } from "@/store/prefs";
import { useSession } from "@/store/session";
import { PageLoading } from "@/components/layout/PageLoading";
import type { Industry } from "@/types/domain";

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
    const flowIndustry = industries.find((i) => i.id === current)?.hasFlow ? current : null;
    router.push(flowIndustry ? `/timeline?industry=${encodeURIComponent(flowIndustry)}` : "/timeline");
  }

  return (
    <>
      <header className="app-header">
        <h1 className="text-[20px] leading-[30px] font-bold tracking-[-0.02em]">관심 산업 선택</h1>
      </header>
      <main className="flex flex-1 flex-col px-5 pt-[22px]">
        <form
          role="search"
          onSubmit={(e) => e.preventDefault()}
          className="flex h-11 items-center gap-2 rounded-md bg-surface pr-3 pl-[13px] focus-within:ring-2 focus-within:ring-ink"
        >
          <label htmlFor="industry-q" className="sr-only">
            산업 검색
          </label>
          <input
            id="industry-q"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="산업 검색"
            className="h-full min-w-0 flex-1 bg-transparent t-text outline-none focus-visible:outline-none placeholder:text-ink-2"
          />
          <button type="submit" className="shrink-0 t-text font-bold text-ink-2">
            검색
          </button>
        </form>

        <h2 className="mt-12 text-[20px] leading-[29px] font-bold tracking-[-0.02em]">관심 산업을 골라주세요</h2>
        <p className="mt-[13px] t-text text-ink-2">
          {guest ? "둘러보기 중에는 브라우저를 닫으면 선택이 사라져요." : "여러 개를 고를 수 있어요."}
        </p>

        {shown.length === 0 ? (
          <p className="mt-8 t-text text-ink-2">‘{q}’에 맞는 산업이 없어요.</p>
        ) : (
          <ul className="mt-[35px] grid grid-cols-2 gap-x-3 gap-y-4" aria-label="산업">
            {shown.map((i) => {
              const on = selected(i.id);
              return (
                <li key={i.id}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(i.id)}
                    className={cn(
                      "flex h-[50px] w-full items-center justify-center rounded-md t-item",
                      on ? "bg-inverse text-white active:bg-action-pressed" : "bg-surface active:bg-neutral-300",
                    )}
                  >
                    {on && <span aria-hidden>✓&nbsp;</span>}
                    {i.name}
                    {!i.hasFlow && <span className={cn("ml-2 t-tiny font-normal", on ? "text-white" : "text-ink-2")}>준비 중</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <section aria-labelledby="picked-title" className="mt-[66px]">
          <h2 id="picked-title" className="t-item-md">
            선택한 산업
          </h2>
          {subs.length === 0 ? (
            <p className="mt-6 border-b border-line pb-4 t-text text-ink-2">아직 고른 산업이 없어요.</p>
          ) : (
            <ul className="mt-6">
              {subs.map((sub) => {
                const name = industries.find((i) => i.id === sub.industryId)?.name ?? sub.industryId;
                return (
                  <li key={sub.industryId} className="flex items-center justify-between border-b border-line pb-[19px] [&+li]:pt-4">
                    <span className="t-item">
                      <span aria-hidden>✓&nbsp;</span>
                      {name}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggle(sub.industryId)}
                      aria-label={`${name} 선택 해제`}
                      className="touch-48 t-small font-bold text-ink-2 active:opacity-60"
                    >
                      선택 해제
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <div className="mt-auto pt-[86px] pb-6">
          <button type="button" onClick={save} disabled={subs.length === 0} className={cn(darkButtonClass, "disabled:opacity-40")}>
            저장하고 관심 산업 홈 보기
          </button>
        </div>
      </main>
    </>
  );
}
