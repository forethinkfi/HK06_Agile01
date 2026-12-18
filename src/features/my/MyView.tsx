"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { PageLoading } from "@/components/layout/PageLoading";
import { Button, ButtonLink, Notice } from "@/components/ui";
import { usePrefs } from "@/store/prefs";
import { signOut, useSession } from "@/store/session";
import type { Industry } from "@/types/domain";

/** 하단 탭 '마이': 관심 산업 확인·변경, 로그아웃, 서비스 안내 */
export function MyView({ industries, analytics }: { industries: Industry[]; analytics: boolean }) {
  const session = useSession();
  const prefs = usePrefs();
  const router = useRouter();

  if (session === undefined || prefs === undefined) return <PageLoading />;

  if (session?.mode !== "member") {
    return (
      <main className="flex flex-1 flex-col gap-4 px-5 pt-6">
        <h1 className="t-heading-sm">마이</h1>
        <Notice>로그인하면 관심 산업과 보관함을 계정에 저장할 수 있어요.</Notice>
        <ButtonLink href="/login">로그인하기</ButtonLink>
      </main>
    );
  }

  const names = prefs.subscriptions
    .map((s) => industries.find((i) => i.id === s.industryId)?.name)
    .filter((n): n is string => Boolean(n));

  return (
    <main className="flex flex-1 flex-col gap-6 px-5 pt-6 pb-6">
      <h1 className="t-heading-sm">마이</h1>

      <section className="flex flex-col gap-3 bg-surface p-4 shadow-default" aria-labelledby="my-interest">
        <h2 id="my-interest" className="t-label-md text-ink-2">
          관심 산업
        </h2>
        <p className="t-body-md">{names.length ? names.join(", ") : "아직 고른 산업이 없어요."}</p>
        <ButtonLink href="/onboarding" variant="secondary">
          관심 산업 바꾸기
        </ButtonLink>
      </section>

      <section className="flex flex-col gap-2 bg-surface p-4 shadow-default" aria-labelledby="my-about">
        <h2 id="my-about" className="t-label-md text-ink-2">
          서비스 안내
        </h2>
        <ul className="flex flex-col gap-1 t-body-sm text-ink-2">
          <li>기사: 한국경제(한경닷컴) 반도체 기사</li>
          <li>기간: 2025년 1월 – 2026년 12월</li>
          <li>사건 요약과 기사 요약은 AI가 근거 기사로 만든 초안이에요. 문장 끝 번호로 근거 기사를 확인할 수 있어요.</li>
          <li>관심 산업과 보관함은 이 기기에 저장돼요.</li>
          {analytics && (
            <li>이용 통계를 위해 Google 애널리틱스를 사용해요. 검색어·메모·기사 내용은 보내지 않아요.</li>
          )}
        </ul>
      </section>

      <Button
        variant="secondary"
        onClick={() => {
          signOut();
          router.replace("/login");
        }}
      >
        <LogOut aria-hidden size={18} /> 로그아웃
      </Button>
    </main>
  );
}
