"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { Button, Chip, Toggle } from "@/components/ui";
import { TopBar } from "@/components/layout/TopBar";
import { readPrefs, savePrefs, type Subscription } from "@/store/prefs";
import { useSession } from "@/store/session";
import { PageLoading } from "@/components/layout/PageLoading";
import type { Industry } from "@/types/domain";

/** 02 관심 설정: 산업 검색, 여러 개 선택, 산업별 알림 켜기·끄기 */
export function OnboardingView({ industries }: { industries: Industry[] }) {
  const session = useSession();
  // 저장소 값을 읽을 수 있게 된 뒤(하이드레이션 후)에 폼을 그린다
  if (session === undefined) return <PageLoading />;
  return <OnboardingForm industries={industries} guest={session?.mode !== "member"} />;
}

function OnboardingForm({ industries, guest }: { industries: Industry[]; guest: boolean }) {
  const router = useRouter();
  // 처음 열 때 저장된 설정을 불러온다
  const [subs, setSubs] = useState<Subscription[]>(() => readPrefs().subscriptions);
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
    // 저장 후 첫 화면은 '산업 흐름'(월별 주요 사건). 흐름이 없는 산업이면 기본(반도체)으로 연다
    const flowIndustry = industries.find((i) => i.id === current)?.hasFlow ? current : null;
    router.push(flowIndustry ? `/timeline?industry=${encodeURIComponent(flowIndustry)}` : "/timeline");
  }

  return (
    <>
      <TopBar back={{ href: "/home", label: "홈" }} />
      <main className="flex flex-1 flex-col px-5 pt-4 pb-8">
        <h1 className="mt-2 t-heading-sm">관심 산업을 골라주세요</h1>
        <p className="mt-1 t-body-sm text-ink-2">
          {guest
            ? "둘러보기 중에는 브라우저를 닫으면 선택이 사라져요."
            : "고른 산업의 흐름을 먼저 보여드려요."}
        </p>

        <label className="mt-5 flex h-[52px] items-center gap-2 rounded-md bg-surface px-4 shadow-default">
          <Search aria-hidden size={24} className="shrink-0 text-ink" />
          <span className="sr-only">산업 검색</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="산업 검색"
            className="h-full flex-1 bg-transparent t-body-md outline-none placeholder:text-ink-3"
          />
        </label>

        <h2 className="mt-6 mb-3 t-label-md text-ink-2">관심 산업 · 복수 선택</h2>
        {shown.length === 0 ? (
          <p className="t-body-sm text-ink-2">‘{q}’에 맞는 산업이 없어요.</p>
        ) : (
          <div className="grid grid-cols-3 gap-3 bg-surface px-3 pt-3 pb-4 shadow-default">
            {shown.map((i) => (
              <Chip key={i.id} selected={selected(i.id)} onClick={() => toggle(i.id)}>
                {i.name}
              </Chip>
            ))}
          </div>
        )}

        {subs.length > 0 && (
          <>
            <h2 className="mt-8 mb-2 t-label-md text-ink-2">선택한 산업의 새 사건 알림</h2>
            <ul className="flex flex-col gap-2">
              {subs.map((s) => {
                const name = industries.find((i) => i.id === s.industryId)?.name ?? s.industryId;
                return (
                  <li
                    key={s.industryId}
                    className="flex h-[52px] items-center justify-between rounded-md bg-surface pr-1 pl-4"
                  >
                    <span className="t-label-lg">
                      {name} · 알림 {s.notifyEnabled ? "켬" : "끔"}
                    </span>
                    <Toggle
                      label={`${name} 새 사건 알림`}
                      checked={s.notifyEnabled}
                      onChange={(next) =>
                        setSubs((prev) =>
                          prev.map((p) => (p.industryId === s.industryId ? { ...p, notifyEnabled: next } : p)),
                        )
                      }
                    />
                  </li>
                );
              })}
            </ul>
            <p className="mt-2 t-caption text-ink-3">알림은 설정만 저장하고, 시연 버전에서는 실제로 보내지 않아요.</p>
          </>
        )}

        <div className="mt-auto flex flex-col gap-2 pt-8">
          <Button onClick={save} disabled={subs.length === 0}>
            저장하고 흐름 보기
          </Button>
          <Button
            variant="ghost"
            size="md"
            className="w-full"
            onClick={() => {
              savePrefs({ ...readPrefs(), currentIndustry: null });
              router.push("/timeline");
            }}
          >
            건너뛰기
          </Button>
        </div>
      </main>
    </>
  );
}
