"use client";

import { useRouter } from "next/navigation";
import { PageLoading } from "@/components/layout/PageLoading";
import { TopBar } from "@/components/layout/TopBar";
import { DarkButtonLink, Rule } from "@/components/wf";
import { readPrefs, savePrefs, usePrefs } from "@/store/prefs";
import { signOut, useSession, type Provider } from "@/store/session";
import type { Industry } from "@/types/domain";

const PROVIDER_TEXT: Record<Provider, string> = { kakao: "카카오", google: "Google", email: "이메일" };

/** 19 내 설정 (와이어프레임): 구독 산업 삭제·추가, 계정, 로그아웃. 아래에 서비스 안내를 덧붙인다 */
export function MyView({ industries, analytics }: { industries: Industry[]; analytics: boolean }) {
  const session = useSession();
  const prefs = usePrefs();
  const router = useRouter();

  if (session === undefined || prefs === undefined) return <PageLoading />;

  if (session?.mode !== "member") {
    return (
      <>
        <TopBar title="내 설정" />
        <main className="flex flex-1 flex-col px-5 pt-8">
          <p className="t-heading-section">로그인하면 관심 산업을 저장할 수 있어요.</p>
          <p className="mt-3 t-body-sm text-ink-2">관심 산업과 보관함을 이어서 볼 수 있어요.</p>
          <DarkButtonLink href="/login" className="mt-8">
            로그인하기
          </DarkButtonLink>
        </main>
      </>
    );
  }

  const subscribed = prefs.subscriptions.flatMap((s) => industries.filter((i) => i.id === s.industryId));

  function unsubscribe(id: string) {
    const now = readPrefs();
    const subscriptions = now.subscriptions.filter((s) => s.industryId !== id);
    // 보고 있던 산업을 지우면 남은 산업 중 흐름이 있는 곳으로 바꾼다
    const next = subscriptions.find((s) => industries.some((i) => i.id === s.industryId && i.hasFlow));
    savePrefs({
      subscriptions,
      currentIndustry: now.currentIndustry === id ? (next?.industryId ?? null) : now.currentIndustry,
    });
  }

  return (
    <>
      <TopBar
        title="내 설정"
        right={
          <button
            type="button"
            onClick={() => {
              signOut();
              router.replace("/articles");
            }}
            className="touch-48 t-label-md text-ink-3 active:text-ink"
          >
            로그아웃
          </button>
        }
      />
      <main className="flex flex-1 flex-col px-5 pt-6 pb-8">
        <section aria-labelledby="my-interest">
          <h2 id="my-interest" className="flex items-center gap-3 t-heading-section">
            <span aria-hidden className="h-1 w-6 shrink-0 bg-link" />
            구독 산업
          </h2>
          {subscribed.length === 0 ? (
            <p className="mt-8 rounded-md bg-card p-4 t-body-sm text-ink-2 shadow-default">아직 고른 산업이 없어요.</p>
          ) : (
            <ul className="mt-8 rounded-md bg-card px-4 shadow-default">
              {subscribed.map((i) => (
                <li key={i.id} className="flex min-h-[52px] items-center justify-between border-b border-line last:border-0">
                  <span className="t-label-lg">{i.name}</span>
                  <button
                    type="button"
                    onClick={() => unsubscribe(i.id)}
                    aria-label={`${i.name} 구독 삭제`}
                    className="touch-48 t-label-sm text-ink-3 active:text-ink"
                  >
                    삭제
                  </button>
                </li>
              ))}
            </ul>
          )}
          <DarkButtonLink href="/onboarding" className="mt-4">
            관심 산업 추가 <span aria-hidden>&nbsp;＋</span>
          </DarkButtonLink>
        </section>

        <section aria-labelledby="my-account" className="mt-20">
          <h2 id="my-account" className="flex items-center gap-3 t-heading-section">
            <span aria-hidden className="h-1 w-6 shrink-0 bg-link" />
            계정
          </h2>
          <div className="mt-8 flex min-h-[52px] items-center justify-between rounded-md bg-card px-4 shadow-default">
            <span className="t-label-lg">로그인 방법</span>
            <span className="t-body-sm text-ink-2">{PROVIDER_TEXT[session.provider]}</span>
          </div>
        </section>

        <section aria-labelledby="my-about" className="mt-20">
          <h2 id="my-about" className="flex items-center gap-3 t-heading-section">
            <span aria-hidden className="h-1 w-6 shrink-0 bg-link" />
            서비스 안내
          </h2>
          <Rule />
          <ul className="mt-8 flex flex-col gap-2 rounded-md bg-card p-4 t-body-sm text-ink-2 shadow-default">
            <li>기사: 한국경제(한경닷컴) AI·자율주행 기사</li>
            <li>기간: 2026년 1월 – 12월</li>
            <li>사건 요약과 기사 요약은 AI가 근거 기사로 만든 초안이에요. 번호로 근거 기사를 확인할 수 있어요.</li>
            <li>관심 산업과 보관함은 이 기기에 저장돼요.</li>
            {analytics && (
              <li>이용 통계를 위해 Google 애널리틱스를 사용해요. 검색어·메모·기사 내용은 보내지 않아요.</li>
            )}
          </ul>
        </section>
      </main>
    </>
  );
}
