"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageLoading } from "@/components/layout/PageLoading";
import { TopBar } from "@/components/layout/TopBar";
import { ButtonLink, Chip, SectionTitle, buttonClass } from "@/components/ui";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { readPrefs, savePrefs, usePrefs, type Prefs } from "@/store/prefs";
import { signOut, useSession } from "@/store/session";
import type { Industry } from "@/types/domain";
import { cn } from "@/lib/utils";

/**
 * 19 내 설정 (Figma 2199:30312, 오너 요청 2026-12-25 로 화면 그대로): 구독 산업(선택 칩 패널 + 수정하기)
 * → 계정(개인 정보 관리 · 로그아웃). 데이터 출처·측정 고지는 '개인 정보 관리' 시트에 둔다.
 */
export function MyView({ industries, analytics }: { industries: Industry[]; analytics: boolean }) {
  const session = useSession();
  const prefs = usePrefs();

  if (session === undefined || prefs === undefined) return <PageLoading />;

  if (session?.mode !== "member") {
    return (
      <>
        <TopBar title="내 설정" />
        <main className="flex flex-1 flex-col px-5 pt-6">
          <SectionTitle as="p">로그인하면 관심 산업을 저장할 수 있어요.</SectionTitle>
          <p className="mt-3 t-body-sm text-ink-2">관심 산업과 보관함을 이어서 볼 수 있어요.</p>
          <ButtonLink href="/login" className="mt-8">
            로그인하기
          </ButtonLink>
        </main>
      </>
    );
  }

  return <MemberSettings industries={industries} analytics={analytics} prefs={prefs} />;
}

function MemberSettings({
  industries,
  analytics,
  prefs,
}: {
  industries: Industry[];
  analytics: boolean;
  prefs: Prefs;
}) {
  const router = useRouter();
  // 구독 산업을 칩으로 늘어놓는다. 칩을 누르면 그때 목록을 붙잡아 두어, 해제해도 그 자리에 남고 다시 누르면 구독된다 (Figma 칩 토글)
  const [heldIds, setHeldIds] = useState<string[] | null>(null);
  const shownIds = heldIds ?? prefs.subscriptions.map((s) => s.industryId);
  // 화면을 떠나도 Next 가 상태를 남겨 두므로(Activity) 붙잡은 목록을 놓아, 수정하기에서 저장하고 돌아오면 새 구독이 보이게 한다
  useLayoutEffect(() => () => setHeldIds(null), []);
  const shown = shownIds.flatMap((id) => industries.filter((i) => i.id === id));
  const subscribed = (id: string) => prefs.subscriptions.some((s) => s.industryId === id);

  function toggle(id: string) {
    setHeldIds(shownIds);
    const now = readPrefs();
    if (now.subscriptions.some((s) => s.industryId === id)) {
      const subscriptions = now.subscriptions.filter((s) => s.industryId !== id);
      // 보고 있던 산업을 지우면 남은 산업 중 흐름이 있는 곳으로 바꾼다
      const next = subscriptions.find((s) => industries.some((i) => i.id === s.industryId && i.hasFlow));
      savePrefs({
        subscriptions,
        currentIndustry: now.currentIndustry === id ? (next?.industryId ?? null) : now.currentIndustry,
      });
    } else {
      const hasFlow = industries.some((i) => i.id === id && i.hasFlow);
      savePrefs({
        subscriptions: [...now.subscriptions, { industryId: id, notifyEnabled: true }],
        currentIndustry: now.currentIndustry ?? (hasFlow ? id : null),
      });
    }
  }

  const session = useSession();
  const [infoOpen, setInfoOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const providerText = session?.mode === "member" ? PROVIDER_TEXT[session.provider] : "";

  // Figma 2199:30312 19: [구독 산업: 소제목 → 16 → 흰 패널(칩 + 수정하기)] → 32 → [계정: 소제목 → 16 → 개인 정보 관리 · 로그아웃(사이 12)]
  return (
    <>
      <TopBar title="내 설정" />
      <main className="flex flex-1 flex-col gap-8 px-5 pt-6 pb-8">
        <section aria-labelledby="my-interest" className="flex flex-col gap-4">
          <SectionTitle id="my-interest">구독 산업</SectionTitle>
          <div className="flex flex-col gap-4 rounded-md bg-card p-4 shadow-default">
            {shown.length === 0 ? (
              <p className="t-body-sm text-ink-2">아직 고른 산업이 없어요.</p>
            ) : (
              <ul className="grid grid-cols-3 gap-x-3 gap-y-3" aria-label="구독 산업">
                {shown.map((i) => {
                  const on = subscribed(i.id);
                  return (
                    <li key={i.id}>
                      <Chip
                        selected={on}
                        onClick={() => toggle(i.id)}
                        aria-label={on ? `${i.name} 구독 중, 누르면 해제` : `${i.name} 다시 구독`}
                        className="w-full px-1"
                      >
                        {i.name}
                      </Chip>
                    </li>
                  );
                })}
              </ul>
            )}
            <Link href="/onboarding?from=my" className={buttonClass("outline")}>
              수정하기
            </Link>
          </div>
          {/* 로그아웃: 구독 산업 패널 바로 아래 가운데 글자 버튼, 누르면 밑줄 + 확인 팝업 (오너 요청 2026-12-26) */}
          <button
            type="button"
            onClick={() => setLogoutOpen(true)}
            aria-haspopup="dialog"
            className={cn(
              "flex min-h-11 items-center self-center px-4 t-label-md text-ink underline-offset-4 active:underline",
              logoutOpen && "underline",
            )}
          >
            로그아웃
          </button>
        </section>

        {/* 개인 정보 관리: 화면 아래쪽 구분선 밑 가운데 옅은 글자 버튼 (오너 요청 2026-12-26, 두더지 없음) */}
        <section aria-label="계정" className="mt-auto flex flex-col items-center border-t border-line pt-2">
          <button type="button" onClick={() => setInfoOpen(true)} aria-haspopup="dialog" className="flex min-h-11 items-center px-4 t-label-sm text-ink-3 underline-offset-4 active:underline">
            개인 정보 관리
          </button>
        </section>
      </main>

      <ConfirmDialog
        open={logoutOpen}
        title="로그아웃할까요?"
        description={"관심 산업과 보관함은 이 기기에 그대로 남아 있어요.\n다시 로그인하면 이어서 볼 수 있어요."}
        confirmText="로그아웃"
        onCancel={() => setLogoutOpen(false)}
        onConfirm={() => {
          setLogoutOpen(false);
          signOut();
          router.replace("/articles");
        }}
      />

      {/* 개인 정보 관리: 로그인 방법과 데이터 저장·측정 안내 (예전 서비스 안내 내용) */}
      <BottomSheet open={infoOpen} onClose={() => setInfoOpen(false)} title="개인 정보 관리">
        <ul className="flex flex-col gap-2 t-body-sm text-ink-2">
          {providerText && <li>로그인: {providerText} (목업 로그인)</li>}
          <li>관심 산업과 보관함은 이 기기에 저장돼요.</li>
          {analytics && <li>이용 통계를 위해 Google 애널리틱스를 사용해요. 검색어·메모·기사 내용은 보내지 않아요.</li>}
          <li>기사: 한국경제(한경닷컴) AI·자율주행 기사, 2026년 1월 – 12월</li>
          <li>사건 요약과 기사 요약은 AI가 근거 기사로 만든 초안이에요. 번호로 근거 기사를 확인할 수 있어요.</li>
        </ul>
        <button type="button" onClick={() => setInfoOpen(false)} className={buttonClass("primary", "lg", "mt-6")}>
          닫기
        </button>
      </BottomSheet>
    </>
  );
}

const PROVIDER_TEXT: Record<"kakao" | "google" | "email", string> = { kakao: "카카오", google: "Google", email: "이메일" };

/**
 * 확인 팝업 (오너 요청 2026-12-26, 로그아웃): 차콜 80% 막 위 가운데 흰 카드(폭 353·모서리 8·기본 그림자, 안쪽 좌우 20·위아래 24). 설명은 한 줄에 한 문장(
).
 * 가운데 정렬로 제목 heading/xsmall 18 → 8 → 설명 body/small 보조색 → 24 → 취소(종이색 Gray) · 확인(차콜 primary) 반반 (사이 12).
 * 네이티브 dialog 로 포커스 가두기·Esc 닫기. 바깥을 누르면 취소.
 */
function ConfirmDialog({
  open,
  title,
  description,
  confirmText,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmText: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  useEffect(() => {
    const d = ref.current;
    return () => {
      if (d?.open) d.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      onClose={() => open && onCancel()}
      onClick={(e) => {
        if (e.target === ref.current) onCancel();
      }}
      aria-labelledby="confirm-title"
      aria-describedby="confirm-desc"
      className="popup-pop m-auto w-[calc(100%-40px)] max-w-[353px] rounded-md bg-card px-5 py-6 text-ink shadow-default backdrop:bg-ink/80"
    >
      <h2 id="confirm-title" className="text-center t-heading-xs">
        {title}
      </h2>
      <p id="confirm-desc" className="mt-2 text-center t-body-sm whitespace-pre-line text-ink-2">
        {description}
      </p>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <button type="button" autoFocus onClick={onCancel} className={buttonClass("gray", "md")}>
          취소
        </button>
        <button type="button" onClick={onConfirm} className={buttonClass("primary", "md")}>
          {confirmText}
        </button>
      </div>
    </dialog>
  );
}
