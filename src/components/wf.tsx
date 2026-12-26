import Link from "next/link";
import { ChevronDown, ChevronUp, Search } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { TrackedLink } from "@/components/analytics/Analytics";
import type { Selection } from "@/lib/analytics";

/*
 * 와이어프레임 v2 공통 조각. 숫자는 Figma '트렌디그 | 전체 30화면'(360 폭, 좌우 19~20px)에서 옮겼다.
 */

/** 돋보기 (v1.15 아이콘: Lucide Outline 24px, 선 2px, 차콜) */
export function SearchIcon({ className }: { className?: string }) {
  return <Search aria-hidden size={24} strokeWidth={2} className={cn("block shrink-0 text-ink", className)} />;
}

/** 접기·펼치기 꺾쇠 (v1.15 드롭다운 chevron 20px). up = 펼친 상태(^) */
export function Chevron({ up }: { up: boolean }) {
  return up ? <ChevronUp aria-hidden size={20} strokeWidth={2} /> : <ChevronDown aria-hidden size={20} strokeWidth={2} />;
}

/** 검색창처럼 보이는 링크 (Figma Input Search 454:68: 52px·흰 배경·모서리 8·그림자, label/large text/tertiary 안내문, 오른쪽 24px 검색 아이콘). 누르면 07-A 키워드 입력으로 */
export function KeywordSearchLink({ href, label = "키워드로 흐름 찾기" }: { href: string; label?: string }) {
  return (
    <Link href={href} className="flex h-[52px] items-center justify-between gap-3 paper-button px-4">
      <span className="t-label-lg text-ink-3">{label}</span>
      <Search aria-hidden size={24} strokeWidth={2} className="shrink-0 text-ink" />
    </Link>
  );
}

/** 헤더 오른쪽 돋보기 링크 */
export function SearchIconLink({ href }: { href: string }) {
  return (
    <Link href={href} aria-label="키워드로 흐름 찾기" className="touch-48 flex size-6 items-center justify-center active:text-action-pressed">
      <SearchIcon />
    </Link>
  );
}

/** 내용 구분선 1px (#CCCCCC) */
export function Rule({ className }: { className?: string }) {
  return <hr className={cn("border-0 border-t border-line", className)} />;
}

/** 제목 줄: 왼쪽 제목, 오른쪽 12px 보조 글자. 액션 가이드 표식이 필요한 구역은 ui 의 SectionTitle 을 쓴다 */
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
      {aside && <div className="shrink-0 t-label-sm text-ink-2">{aside}</div>}
    </div>
  );
}

/** 차콜 프라이머리 버튼 (v1.15: 52px·모서리 8·좌우 16·label/large 흰 글자·기본 그림자) */
export const darkButtonClass =
  "flex h-[52px] w-full items-center justify-center gap-2 rounded-md bg-action px-4 t-label-lg text-white shadow-default active:bg-action-pressed";

export function DarkButtonLink(props: ComponentProps<typeof Link>) {
  return <Link {...props} className={cn(darkButtonClass, props.className)} />;
}

/** 하단 탭 바와 찢긴 가장자리(약 76px) 바로 위에 붙어 있는 버튼 줄. 스크롤하지 않아도 보인다. main 의 마지막에 둔다 */
export function StickyActions({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className="sticky bottom-[calc(76px+env(safe-area-inset-bottom))] z-10 -mx-5 mt-auto pt-5">
      <div className={cn("border-t border-line bg-paper px-5 pt-3 pb-5", className)}>{children}</div>
    </div>
  );
}

/** 세컨더리 버튼 (v1.15: 흰색·차콜 label/large·52px·모서리 8·기본 그림자). 더보기·접기·흐름 보기 */
export const grayButtonClass =
  "flex h-[52px] w-full items-center justify-center gap-2 rounded-md bg-card px-4 t-label-lg text-ink shadow-default active:bg-surface";

/** 날짜 + 제목 + › 한 줄 (사건 목록) */
export function DateRow({ date, title, href, select }: { date: string; title: string; href: string; select?: Selection }) {
  const className = "flex min-h-16 items-center gap-3 p-4 paper-card";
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
