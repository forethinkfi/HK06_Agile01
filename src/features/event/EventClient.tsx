"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { SectionTitle, Tag } from "@/components/ui";
import { Check, X } from "lucide-react";

/**
 * 사건 상세 탭 2개 (Figma 10 2063:7389 · 11 2063:8081, TAB 825:7113): 타임라인 / n월 기사만 보기.
 * TAB_Item: heading/section 16 굵게 + 8px + 48×4 밑줄, 탭 사이 30px. 선택됨은 코발트, 아니면 text/tertiary.
 * 탭 줄과 내용 사이 32px. 방향키·Home·End 로 이동.
 */
export function EventTabs({
  initial,
  monthText,
  flow,
  month,
}: {
  initial: "flow" | "month";
  monthText: string;
  flow: ReactNode;
  month: ReactNode;
}) {
  const [tab, setTab] = useState(initial);
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const tabs = [
    { id: "flow" as const, label: "타임라인" },
    { id: "month" as const, label: `${monthText} 기사만 보기` },
  ];
  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const i = tabs.findIndex((t) => t.id === tab);
    let next = -1;
    if (e.key === "ArrowRight") next = (i + 1) % tabs.length;
    else if (e.key === "ArrowLeft") next = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    if (next < 0) return;
    e.preventDefault();
    select(tabs[next].id);
    refs.current[tabs[next].id]?.focus();
  }
  function select(id: "flow" | "month") {
    setTab(id);
    // 고른 탭을 주소에 남긴다: 기사를 보고 돌아오면 같은 탭
    const url = new URL(window.location.href);
    if (id === "month") url.searchParams.set("tab", "month");
    else url.searchParams.delete("tab");
    window.history.replaceState(null, "", url);
  }
  return (
    <>
      <div
        role="tablist"
        onKeyDown={onKeyDown}
        aria-label="사건 보기 방식"
        className="flex justify-center gap-8 px-8"
      >
        {tabs.map((t) => {
          const on = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`tab-${t.id}`}
              ref={(el) => {
                refs.current[t.id] = el;
              }}
              aria-selected={on}
              tabIndex={on ? 0 : -1}
              aria-controls={`panel-${t.id}`}
              onClick={() => select(t.id)}
              className={cn(
                // TAB_Item (825:6787): 레이블 + 8px + 48×4 밑줄. 선택됨은 코발트, 선택 안됨은 text/tertiary
                "flex flex-col items-center gap-2 t-heading-section whitespace-nowrap focus-visible:-outline-offset-4!",
                on ? "text-link" : "text-ink-3",
              )}
            >
              {t.label}
              <span aria-hidden className={cn("h-1 w-12", on ? "bg-link" : "bg-ink-3")} />
            </button>
          );
        })}
      </div>
      <div role="tabpanel" id="panel-flow" aria-labelledby="tab-flow" hidden={tab !== "flow"} className="mt-8">
        {flow}
      </div>
      <div role="tabpanel" id="panel-month" aria-labelledby="tab-month" hidden={tab !== "month"} className="mt-8">
        {month}
      </div>
    </>
  );
}

// ───────────── 09 AI 요약 (가운데 팝업) ─────────────

const OPEN_EVENT = "trandig:open-summary";
/** 요약 카드가 두더지에게 빨려 들어가기 시작할 때 (두더지가 꿀꺽 움찔한다) */
const SUCK_EVENT = "trandig:summary-suck";
/** 팝업이 열린 동안 떠 있는 두더지를 누르면 팝업을 닫는다 (두더지에게 빨려 들어감) */
const CLOSE_EVENT = "trandig:close-summary";

/**
 * 떠 있는 두더지(.mole-fab) 하나를 팝업 위로 올리거나 내린다 (오너 요청 2026-12-26: 팝업 안 두더지 그림과 통합).
 * 모달 dialog 는 top layer 라 보통 요소는 막 아래로 깔린다. 두더지를 manual popover 로 열면 dialog 보다 나중에
 * top layer 에 올라가 막·카드 위에 보인다. 내릴 때는 popover 속성을 지워 원래 fixed 버튼으로 돌아간다.
 */
function liftMole(on: boolean) {
  const fab = document.querySelector<HTMLElement>(".mole-fab");
  if (!fab || typeof fab.showPopover !== "function") return;
  try {
    if (fab.hasAttribute("popover") && fab.matches(":popover-open")) fab.hidePopover();
    if (on) {
      fab.setAttribute("popover", "manual");
      fab.showPopover();
    } else fab.removeAttribute("popover");
  } catch {
    // popover 를 못 쓰는 브라우저는 두더지가 막 아래에 남는다
  }
}

/** 두더지가 꿀꺽 움찔하는 움직임. 떠 있는 두더지와 팝업 안 두더지가 같은 순간에 같이 움직여 이어 보인다 */
const GULP: Keyframe[] = [
  { transform: "scale(1, 1)" },
  { transform: "scale(1.18, 0.86)", offset: 0.35 },
  { transform: "scale(0.94, 1.08)", offset: 0.7 },
  { transform: "scale(1, 1)" },
];
const GULP_TIMING: KeyframeAnimationOptions = { duration: 440, delay: 560, easing: "ease-out" };

/** 떠 있는 두더지 버튼 자리 (ReopenSummaryButton 과 팝업 안 두더지가 같은 자리) */
const MOLE_SPOT = "right-[max(12px,calc(50%-184.5px))] bottom-[calc(80px+env(safe-area-inset-bottom))] h-[64px] w-[68px]";
const MOLE_SRC = "/figma/mole-mail.webp";

/**
 * AI 요약 팝업 (Figma AI_Summary_cardnews 1839:31600 · 'AI 요약 · 본문형' 2063:10749 / '근거형' 2063:10824).
 * 사건 상세 흐름 요약과 키워드 전체 요약이 함께 쓴다 (오너 요청 2026-12-26).
 * autoOpen 이면 화면에 들어올 때마다 누르지 않아도 먼저 열린다 (오너 요청 2026-12-24). 차콜 80% 막 위 흰 카드(모서리 8).
 * 카드는 조금 작게 두고 오른쪽 아래 우체부 두더지가 카드 모서리에 걸쳐 앉는다 (오너 요청 2026-12-26).
 * 카드 위아래는 찢어진 종이 테, 오른쪽 위 X(닫기), 왼쪽 위 북마크(있으면), 오른쪽 아래 쪽 표시.
 * 1쪽 요약, 2쪽 근거 기사. 옆으로 밀거나 쪽 표시를 눌러 넘긴다. X·바깥·Esc 로 닫으면 두더지에게 빨려 들어간다.
 * 떠 있는 두더지 버튼(ReopenSummaryButton)으로 다시 연다.
 */
export function SummarySheet({
  openKey,
  autoOpen = true,
  title = "사건 AI 요약",
  scrap,
  evidence,
  children,
}: {
  /** 이 값이 바뀌면(다른 사건·검색어) 다시 먼저 연다 */
  openKey: string;
  autoOpen?: boolean;
  /** 스크린 리더용 팝업 이름 */
  title?: string;
  /** 왼쪽 위 북마크 (사건 스크랩 버튼) */
  scrap?: ReactNode;
  /** 2쪽: 근거 기사 목록 */
  evidence: ReactNode;
  /** 1쪽: 요약 */
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(0);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 모달(dialog.showModal)은 하이드레이션 뒤에만 열 수 있다
    if (autoOpen) setOpen(true);
    const show = () => setOpen(true);
    const hide = () => requestCloseRef.current();
    window.addEventListener(OPEN_EVENT, show);
    window.addEventListener(CLOSE_EVENT, hide);
    return () => {
      window.removeEventListener(OPEN_EVENT, show);
      window.removeEventListener(CLOSE_EVENT, hide);
    };
  }, [openKey, autoOpen]);

  // 화면을 떠날 때(링크로 이동 등) 열린 채 사라지면 보이지 않는 모달이 남아 화면을 막는다. 떠나기 전에 닫는다
  // 정리 때 닫은 것은 사용자가 닫은 게 아니다 (개발 모드 이중 실행·화면 숨김에서 close 이벤트가 늦게 온다)
  const skipClose = useRef(false);
  useEffect(() => {
    const d = ref.current;
    return () => {
      if (d?.open) {
        skipClose.current = true;
        d.close();
      }
      liftMole(false);
    };
  }, []);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      liftMole(true);
      // 다시 열면 늘 1쪽부터
      track.current?.scrollTo({ left: 0 });
    }
    if (!open) {
      if (d.open) d.close();
      liftMole(false);
    }
  }, [open]);

  // 닫을 때 카드 한 장이 오른쪽 아래 우체부 두더지(.mole-fab)의 편지 봉투로 빨려 들어간다 (오너 요청 2026-12-24).
  // 지니가 램프로 빨려 들어가듯: 두더지가 든 편지 봉투를 중심으로 줄어들고(그 점이 화면 안이라 화면 밖으로 나가지 않음),
  // 윤곽(clip-path)은 두더지 쪽으로 깔때기처럼 오므라들며, 원근으로 구멍 안쪽으로 기울어 들어간다.
  // 팝업 안 두더지가 카드 앞에 있어 카드가 두더지 품으로 들어가는 것처럼 보인다.
  // 움직임 줄이기거나 두더지가 없으면 바로 닫는다.
  const closing = useRef(false);
  const requestCloseRef = useRef<() => void>(() => undefined);
  useEffect(() => {
    requestCloseRef.current = requestClose;
  });
  function requestClose() {
    const d = ref.current;
    const el = card.current;
    if (!d || !d.open || !el || closing.current) return;
    const fab = document.querySelector<HTMLElement>(".mole-fab");
    if (!fab || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setOpen(false);
      return;
    }
    closing.current = true;
    const c = el.getBoundingClientRect();
    const f = fab.getBoundingClientRect();
    // 두더지가 들고 있는 편지 봉투(그림 왼쪽 22%·위 32%)를 흡입 중심으로, 카드 기준 좌표로
    const ox = f.left + f.width * 0.22 - c.left;
    const oy = f.top + f.height * 0.32 - c.top;
    el.style.transformOrigin = `${ox}px ${oy}px`;
    const DURATION = 620;
    const suck = el.animate(
      [
        {
          transform: "perspective(700px) rotateX(0deg) rotateY(0deg) scale(1, 1)",
          clipPath: "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)",
          opacity: 1,
        },
        // 부풀지 않고 바로 끌려 들어간다 (오너 요청 2026-12-26)
        // 끌려감: 두더지 쪽(아래·오른쪽) 모서리부터 오므라든다
        {
          transform: "perspective(700px) rotateX(14deg) rotateY(-10deg) scale(0.78, 0.86)",
          clipPath: "polygon(0% 0%, 100% 0%, 100% 100%, 34% 100%)",
          opacity: 1,
          offset: 0.45,
        },
        {
          transform: "perspective(700px) rotateX(26deg) rotateY(-18deg) scale(0.36, 0.5)",
          clipPath: "polygon(22% 0%, 100% 0%, 100% 100%, 74% 100%)",
          opacity: 1,
          offset: 0.78,
        },
        // 삼킴
        {
          transform: "perspective(700px) rotateX(34deg) rotateY(-24deg) scale(0.02, 0.06)",
          clipPath: "polygon(70% 0%, 100% 0%, 100% 100%, 96% 100%)",
          opacity: 0,
        },
      ],
      { duration: DURATION, easing: "cubic-bezier(0.5, 0, 0.8, 0.35)", fill: "forwards" },
    );
    try {
      d.animate([{ opacity: 1 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }], {
        duration: DURATION,
        easing: "ease-in",
        pseudoElement: "::backdrop",
        fill: "forwards",
      });
    } catch {
      // ::backdrop 애니메이션을 못 하는 브라우저는 막이 그냥 사라진다
    }
    window.dispatchEvent(new Event(SUCK_EVENT));
    suck.finished
      .catch(() => undefined)
      .then(() => {
        closing.current = false;
        d.close(); // onClose 가 open 을 false 로 바꾼다
        d.getAnimations({ subtree: true }).forEach((a) => a.cancel()); // 다시 열 때 원래 모양으로 (막 포함)
        el.style.transformOrigin = "";
      });
  }

  function goTo(i: number) {
    const t = track.current;
    if (!t) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    t.scrollTo({ left: i * t.clientWidth, behavior: reduce ? "auto" : "smooth" });
  }

  return (
    <dialog
      ref={ref}
      onClose={() => {
        if (skipClose.current) {
          skipClose.current = false;
          return;
        }
        setOpen(false);
        setPage(0);
      }}
      onCancel={(e) => {
        // Esc: 바로 닫지 않고 빨려 들어가는 효과 뒤에 닫는다
        e.preventDefault();
        requestClose();
      }}
      onClick={(e) => {
        // 카드 바깥(막·두더지 자리)을 누르면 닫는다
        if (!card.current?.contains(e.target as Node)) requestClose();
      }}
      aria-labelledby="summary-title"
      className="popup-pop fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-visible bg-transparent p-0 text-ink backdrop:bg-ink/80"
    >
      <h2 id="summary-title" className="sr-only">
        {title}
      </h2>
      {/* 카드 자리: 위 64, 아래는 두더지(바닥에서 80~144)가 카드 오른쪽 아래 모서리에 걸치도록 100. 카드는 아래(두더지 쪽)에 붙인다 */}
      <div className="mx-auto flex h-full w-full max-w-[393px] flex-col items-center justify-end px-7 pt-16 pb-[calc(100px+env(safe-area-inset-bottom))]">
        <div ref={card} className="relative flex w-full flex-col items-center overflow-hidden rounded-md bg-card shadow-default">
          <div aria-hidden className="torn-card-top shrink-0" />
          <div
            ref={track}
            tabIndex={-1}
            onScroll={(e) => {
              const t = e.currentTarget;
              setPage(Math.round(t.scrollLeft / Math.max(1, t.clientWidth)));
            }}
            className="flex w-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain focus-visible:outline-none! [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <section
              aria-label="요약 1/2"
              className="max-h-[calc(100dvh-320px-env(safe-area-inset-bottom))] w-full shrink-0 snap-start overflow-y-auto px-4 pt-10 pb-10"
            >
              {children}
            </section>
            <section
              aria-label="근거 기사 2/2"
              className="flex max-h-[calc(100dvh-320px-env(safe-area-inset-bottom))] w-full shrink-0 snap-start flex-col overflow-y-auto px-4 pt-10 pb-10"
            >
              {evidence}
            </section>
          </div>
          <div aria-hidden className="torn-card-bottom shrink-0" />
          {/* 왼쪽 위 북마크, 오른쪽 위 X 24px (닫기) — 오너 요청(2026-12-25)으로 Figma 와 좌우를 바꿈 */}
          {scrap && <div className="absolute top-4 left-4">{scrap}</div>}
          <button
            type="button"
            onClick={requestClose}
            aria-label="AI 요약 닫기"
            className="touch-48 absolute top-4 right-4 flex size-8 items-center justify-center rounded-md text-ink active:bg-surface"
          >
            <X aria-hidden size={24} strokeWidth={2} />
          </button>
          {/* 쪽 표시: 고른 쪽은 24×4, 나머지는 4×4. 두더지에 가리지 않게 왼쪽 아래.
              두 점이 붙어 있어 touch-48 이면 누르는 영역이 겹친다. 첫 점은 왼쪽, 둘째 점은 오른쪽으로 넓힌다 */}
          <div className="absolute bottom-5 left-0 flex h-4 items-center">
            {[0, 1].map((i) => (
              <button
                key={i}
                type="button"
                aria-label={i === 0 ? "요약 보기" : "근거 기사 보기"}
                aria-current={page === i ? "true" : undefined}
                onClick={() => goTo(i)}
                className={cn("flex h-12 shrink-0 items-center focus-visible:-outline-offset-2!", i === 0 ? "pr-1 pl-7" : "pr-10 pl-1")}
              >
                <span aria-hidden className={cn("block h-1 rounded-full bg-ink transition-[width] duration-200", page === i ? "w-6" : "w-1")} />
              </button>
            ))}
          </div>
        </div>
      </div>
      {/* 모달이 열린 동안 바깥(떠 있는 두더지 포함)은 누를 수 없어, 두더지 자리에 보이지 않는 닫기 영역을 둔다. 그림은 떠 있는 두더지 하나뿐 */}
      <button
        type="button"
        tabIndex={-1}
        aria-hidden
        onClick={requestClose}
        className={cn("absolute block cursor-pointer bg-transparent", MOLE_SPOT)}
      />
    </dialog>
  );
}

/**
 * AI 요약 다시 보기 — 편지·소포를 든 우체부 두더지 버튼 (오너 요청 2026-12-24, 그림 public/figma/mole-mail.webp).
 * 하단 탭 바(찢긴 종이 가장자리 포함) 위에 온전히 보이게 그 위(z-30, 바닥에서 80px)에 늘 떠 있다. 크기 68×64.
 * 움직임만 준다: 3초마다 통통 뛰어 누르라고 알린다 (움직임 줄이기 설정이면 멈춤).
 * 요약 팝업을 닫으면 카드가 이 두더지에게 빨려 들어가고, 두더지가 꿀꺽 움찔한다.
 */
export function ReopenSummaryButton({ label }: { label: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  // 요약 카드를 삼키는 순간 꿀꺽: 카드가 거의 다 들어간 0.56초 뒤 몸을 움찔
  useEffect(() => {
    function gulp() {
      ref.current?.animate(GULP, GULP_TIMING);
    }
    window.addEventListener(SUCK_EVENT, gulp);
    return () => window.removeEventListener(SUCK_EVENT, gulp);
  }, []);
  return (
    <button
      ref={ref}
      type="button"
      // 팝업이 열려 있으면(두더지가 팝업 위로 올라와 있으면) 닫고, 아니면 연다
      onClick={(e) => window.dispatchEvent(new Event(e.currentTarget.hasAttribute("popover") ? CLOSE_EVENT : OPEN_EVENT))}
      aria-haspopup="dialog"
      aria-label={label}
      title={label}
      // popover 로 올라갈 때 브라우저 기본 popover 모양(가운데·테두리·안쪽 여백)을 지운다
      className={cn("mole-fab fixed top-auto left-auto z-30 m-0 block origin-bottom overflow-visible border-0 bg-transparent p-0", MOLE_SPOT)}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- 68×64 고정 크기 꾸밈 그림 */}
      <img src={MOLE_SRC} alt="" width={68} height={64} className="mole-fab-hop block h-full w-full drop-shadow-[0_4px_6px_#292d3226]" />
    </button>
  );
}

// ───────────── 10 사건 타임라인 ─────────────

export interface TimelineStepView {
  label: string;
  date: string;
  /** 큰 줄(기사 제목). 없으면 text 만 큰 줄로 */
  headline: string | null;
  text: string;
  articleCount: number;
  /** 이 단계의 근거 기사만 보는 12 관련 기사 주소 */
  href: string;
  /** '현재' 단계: 단계 이름과 날짜에 노란 형광펜 */
  current?: boolean;
}

/**
 * 타임라인 (Figma 10 'SLOT_Section' + NEWS_TimelinePanel 446:784):
 * 소제목(GUIDE_Action '타임라인' + 오른쪽 북마크) 16px 아래 흰 패널(안쪽 16, 줄 간격 16).
 * 단계마다 왼쪽 18px 칸(왼쪽 6 띄우고 12px 차콜 네모 표식 + 4px + 2px 세로선)과 16px 띄운 종이색 패널(안쪽 12):
 * '단계 날짜'(12) · 오른쪽 코발트 '뉴스 n', 4px 아래 label/medium 제목과 보조색 설명.
 */
export function EventTimeline({ steps, aside }: { steps: TimelineStepView[]; aside?: ReactNode }) {
  return (
    <section aria-labelledby="timeline-title" className="flex flex-col gap-4">
      <SectionTitle id="timeline-title" aside={aside}>
        타임라인
      </SectionTitle>
      {steps.length === 0 ? (
        <p className="rounded-md bg-card p-4 t-body-sm text-ink-2 shadow-default">아직 확인된 후속 기사가 없어요.</p>
      ) : (
        <ol className="flex flex-col gap-4 rounded-md bg-card p-4 shadow-default">
          {steps.map((s, i) => (
            <li key={i} className="flex gap-4">
              <span aria-hidden className="flex w-[18px] shrink-0 flex-col items-center gap-1 self-stretch pl-1">
                {/* Figma 10 TIMELINE_Line: '현재' 단계는 차콜 네모 대신 노란 체크 */}
                {s.current ? (
                  <Check size={20} strokeWidth={3.5} className="-mx-1 -mt-1 shrink-0 text-highlight" />
                ) : (
                  <span className="aspect-square w-full shrink-0 rounded-sm bg-inverse" />
                )}
                <span className="w-[2px] flex-1 rounded-full bg-inverse" />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-1 rounded-md bg-paper p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="flex items-center gap-2 text-ink">
                    {/* Figma 10 TAG: 단계 이름은 흰 태그, '현재' 단계만 노란 태그(Highlight). 날짜는 그대로 (오너 요청 2026-12-25) */}
                    <Tag tone={s.current ? "highlight" : "default"}>{s.label}</Tag>
                    <span className="sr-only">, </span>
                    <span className="t-meta">{s.date}</span>
                  </p>
                  <Link href={s.href} className="touch-48 shrink-0 t-label-sm text-link active:text-link-pressed">
                    뉴스 {s.articleCount}
                    <span className="sr-only">건, 관련 기사 보기</span>
                  </Link>
                </div>
                <p className="t-label-md text-ink">{s.headline ?? s.text}</p>
                {s.headline && <p className="t-label-md text-ink-2">{s.text}</p>}
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
