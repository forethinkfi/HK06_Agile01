import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { TrackedLink } from "@/components/analytics/Analytics";
import type { Selection } from "@/lib/analytics";

/*
 * 와이어프레임 v2 공통 조각. 숫자는 Figma '트렌디그 | 전체 30화면'(360 폭, 좌우 19~20px)에서 옮겼다.
 */

/** 돋보기 (Figma 에셋 그대로, 19.78×18.36) */
export function SearchIcon({ className }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/wf/search.svg" alt="" aria-hidden width={19.7782} height={18.364} className={cn("block", className)} />;
}

/** 접기·펼치기 꺾쇠: Figma 의 8px 선 두 개를 ±40° 기울여 만든다. up = 펼친 상태(^) */
export function Chevron({ up }: { up: boolean }) {
  const line = (deg: number) => (
    <span className="flex h-[5.142px] w-[6.128px] items-center justify-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/wf/line.svg" alt="" aria-hidden width={8} height={1.8} className="block max-w-none" style={{ transform: `rotate(${deg}deg)` }} />
    </span>
  );
  return (
    <span aria-hidden className="inline-flex items-center">
      {line(up ? -40 : 40)}
      {line(up ? 40 : -40)}
    </span>
  );
}

/** 회색 검색 칸처럼 보이는 링크 (320×46, 반경 10). 누르면 07-A 키워드 입력으로 */
export function KeywordSearchLink({ href, label = "키워드로 흐름 찾기" }: { href: string; label?: string }) {
  return (
    <Link href={href} className="flex h-[46px] items-center gap-[13px] rounded-[10px] bg-surface px-4 active:bg-neutral-300">
      <SearchIcon />
      <span className="text-[15px] leading-[22px] tracking-[-0.02em] text-ink-2">{label}</span>
    </Link>
  );
}

/** 헤더 오른쪽 돋보기 링크 */
export function SearchIconLink({ href }: { href: string }) {
  return (
    <Link href={href} aria-label="키워드로 흐름 찾기" className="touch-48 flex size-6 items-center justify-center active:opacity-60">
      <SearchIcon />
    </Link>
  );
}

/** 1px 회색 구분선 */
export function Rule({ className }: { className?: string }) {
  return <hr className={cn("border-0 border-t border-line", className)} />;
}

/** 제목 줄: 왼쪽 제목, 오른쪽 13px 굵은 보조 글자 */
export function TitleRow({
  as: Tag = "h2",
  title,
  aside,
  className,
  titleClass = "t-screen",
  id,
}: {
  as?: "h1" | "h2" | "h3";
  title: ReactNode;
  aside?: ReactNode;
  className?: string;
  titleClass?: string;
  id?: string;
}) {
  return (
    <div className={cn("flex items-baseline justify-between gap-3", className)}>
      <Tag id={id} className={cn("min-w-0", titleClass)}>
        {title}
      </Tag>
      {aside && <div className="shrink-0 t-small font-bold text-ink-2">{aside}</div>}
    </div>
  );
}

/** 검은 큰 버튼 (320×48, 반경 8, 15px 흰 글자) */
export const darkButtonClass =
  "flex h-12 w-full items-center justify-center gap-1 rounded-md bg-inverse t-item text-white active:bg-action-pressed";

export function DarkButtonLink(props: ComponentProps<typeof Link>) {
  return <Link {...props} className={cn(darkButtonClass, props.className)} />;
}

/** 회색 보조 버튼 (더보기·접기) */
export const grayButtonClass =
  "flex h-[46px] w-full items-center justify-center gap-1 rounded-[10px] bg-surface t-text font-bold text-ink active:bg-neutral-300";

/** 날짜 + 제목 + › 한 줄 (사건 목록) */
export function DateRow({ date, title, href, select }: { date: string; title: string; href: string; select?: Selection }) {
  const className = "flex min-h-16 items-center gap-3 py-3 active:bg-surface";
  const body = (
    <>
      <span className="w-11 shrink-0 t-small text-ink-2">{date}</span>
      <span className="min-w-0 flex-1 t-item">{title}</span>
      <span aria-hidden className="shrink-0 t-card text-ink-2">
        ›
      </span>
    </>
  );
  return select ? (
    <TrackedLink href={href} select={select} className={className}>
      {body}
    </TrackedLink>
  ) : (
    <Link href={href} className={className}>
      {body}
    </Link>
  );
}
