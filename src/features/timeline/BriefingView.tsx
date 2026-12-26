"use client";

import { ChevronLeft } from "lucide-react";
import { useEffect } from "react";
import Link from "next/link";
import { PageLoading } from "@/components/layout/PageLoading";
import { useMemberOnly } from "@/components/ui/FlowLogin";
import { SearchIconLink } from "@/components/wf";
import { briefingHref } from "@/lib/briefing";
import { cn } from "@/lib/utils";
import type { Industry } from "@/types/domain";

export interface BriefingItem {
  id: string;
  title: string;
  publisher: string;
  /** '오늘'·'2일 전' 또는 날짜 */
  age: string;
  /** 어제·오늘 기사 */
  fresh: boolean;
  /** MM.DD */
  date: string;
  /** 사실·맥락·영향 한 문장씩. 요약이 없는 항목은 뺀다 */
  parts: { label: string; text: string }[];
}

/**
 * 브리핑: 최신 뉴스 알림을 누르면 온다. 디자인은 05 놓친 소식 전체(와이어프레임 v2)의 머리글·카드를 따른다.
 * 기사마다 사실·맥락·영향을 한 문장씩 보여주고, 전체 요약과 원문은 기사 상세에서 본다.
 */
export function BriefingView({ industry, items, aiSummary }: { industry: Industry; items: BriefingItem[]; aiSummary: boolean }) {
  const here = briefingHref(industry.id);
  const member = useMemberOnly(here);

  // 알림에서 고른 기사로 맞춘다 (로그인 확인이 끝난 뒤에야 카드가 그려져 브라우저가 스스로 찾지 못한다)
  useEffect(() => {
    if (member && location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
  }, [member]);

  if (!member) return <PageLoading />;
  return (
    <>
      <header className="app-header torn-top">
        <Link
          href={`/timeline?industry=${encodeURIComponent(industry.id)}`}
          className="touch-48 flex min-w-0 items-center gap-3 t-screen active:text-action-pressed"
        >
          <ChevronLeft aria-hidden size={24} strokeWidth={2} className="shrink-0" />
          <h1>브리핑</h1>
          {items.some((a) => a.fresh) && <span className="ml-1 rounded-sm bg-inverse px-2 py-px t-tag text-white">NEW</span>}
        </Link>
        <SearchIconLink href={`/search?industry=${encodeURIComponent(industry.id)}`} />
      </header>

      <main className="flex flex-1 flex-col px-5 pt-5 pb-6">
        {items.length === 0 ? (
          <p className="py-8 t-text text-ink-2">아직 정리할 기사가 없어요.</p>
        ) : (
          <>
            {/* 제목 heading/medium 24 (오너 요청 2026-12-26, 16 에서 키움) */}
            <h2 className="t-heading-md">
              {industry.name} 최신 뉴스 {items.length}건
            </h2>
            <p className="mt-1 t-tiny text-ink-2">기사마다 사실·맥락·영향을 한 문장씩 보여줘요</p>
            <ul className="mt-4 flex flex-col gap-4">
              {items.map((a) => (
                <li key={a.id} id={`news-${a.id}`} className="scroll-mt-[76px]">
                  <BriefingCard item={a} from={here} />
                </li>
              ))}
            </ul>
            {aiSummary && <p className="mt-6 t-small text-ink-2">AI가 기사로 정리한 요약이에요. 원문으로 확인해 주세요.</p>}
          </>
        )}
      </main>
    </>
  );
}

/** 기사 카드 (흰 종이): 시점 칩 + 매체·날짜, 제목, 사실·맥락·영향, 기사 보기 */
function BriefingCard({ item: a, from }: { item: BriefingItem; from: string }) {
  return (
    <article className="flex flex-col gap-2 bg-card p-4 shadow-default">
      <span className="flex items-center gap-2">
        <span className={cn("inline-flex h-[22px] items-center rounded-sm px-2 t-tag text-ink", a.fresh ? "bg-highlight" : "bg-paper")}>
          {a.age}
        </span>
        <span className="t-tiny text-ink-2">
          {a.publisher} · {a.date}
        </span>
      </span>
      <h3 className="t-heading-xs">{a.title}</h3>
      {a.parts.length > 0 ? (
        <dl className="mt-1 flex flex-col gap-2">
          {a.parts.map((p) => (
            <div key={p.label} className="flex gap-3">
              <dt className="shrink-0 t-label-sm">{p.label}</dt>
              <dd className="min-w-0 t-small text-ink-2">{p.text}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="t-small text-ink-2">이 기사의 요약은 아직 준비 중이에요.</p>
      )}
      <Link
        href={`/articles/${a.id}?from=${encodeURIComponent(from)}`}
        aria-label={`기사 보기: ${a.title}`}
        className="touch-48 mt-1 self-end t-tiny font-bold text-link active:text-action-pressed"
      >
        기사 보기 <span aria-hidden>&nbsp;›</span>
      </Link>
    </article>
  );
}
