import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { ChevronDown, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { LABEL_TEXT, type ClaimLabel } from "@/types/domain";

/*
 * 공통 UI. 디자인 시스템 v1.15 기준.
 * - Hover 없음, 누를 때(active) action-pressed.
 * - 버튼·칩·기사 카드·일반 패널에는 테두리를 쓰지 않는다.
 * - 버튼: 프라이머리 차콜 / CTA 코발트 / 세컨더리 흰색 / 텍스트(투명, text/tertiary). 높이 52·모서리 8·좌우 16.
 */

type ButtonVariant = "primary" | "cta" | "danger" | "secondary" | "outline" | "gray" | "ghost" | "text" | "highlight";
type ButtonSize = "lg" | "md" | "sm";

const buttonBase =
  "touch-48 inline-flex items-center justify-center gap-2 rounded-md select-none transition-colors disabled:cursor-not-allowed";
const buttonVariant: Record<ButtonVariant, string> = {
  primary:
    "bg-action text-white shadow-default active:bg-action-pressed disabled:bg-action-disabled disabled:text-ink-3",
  cta: "bg-link text-white shadow-default active:bg-link-pressed disabled:bg-action-disabled disabled:text-ink-3",
  /** 삭제처럼 되돌릴 수 없는 행동: semantic negative(#A73D3A) 바탕 + 흰 글자 (대비 약 6:1) */
  danger: "bg-negative text-white shadow-default active:bg-[#8c3330] disabled:bg-action-disabled disabled:text-ink-3",
  secondary: "bg-card text-ink shadow-default active:bg-surface disabled:text-ink-3",
  /** Figma BTN Type=Outline (1478:10340): 투명 배경 + 1px 차콜 테두리(오너 요청 2026-12-26, 2px 에서). 누르면 차콜 */
  outline: "border border-ink text-ink active:bg-action active:text-white disabled:border-action-disabled disabled:text-action-disabled",
  /** Figma BTN Type=Gray (1478:15430): 종이색 배경 + 기본 그림자 (흰 패널 위 보조 행동) */
  gray: "bg-paper text-ink shadow-default active:bg-surface disabled:text-ink-3",
  ghost: "text-ink-2 active:bg-surface",
  /** 텍스트 버튼: 투명 배경, text/tertiary, 그림자 없음 (건너뛰기 등 보조 행동) */
  text: "text-ink-3 active:text-ink",
  /** 노란 배경 + 차콜 글자 (카카오 로그인 등). 흰 글자는 대비가 낮아 쓰지 않는다 */
  highlight: "bg-highlight text-ink shadow-default active:bg-highlight-soft",
};
/**
 * md 44px·sm 32px 은 v1.7 버튼 변형 높이(52px)와 다른 보조 용도 예외다.
 * 패널·시트·카드 안 보조 행동(취소·닫기·건너뛰기 등)에 쓰고, 터치 영역은 touch-48 로 48px 을 확보한다.
 * 근거: docs/03-design/design-system-exceptions.md
 */
const buttonSize: Record<ButtonSize, string> = {
  lg: "h-[52px] px-4 t-label-lg w-full",
  md: "h-11 px-4 t-label-md",
  sm: "h-8 px-3 t-label-sm",
};

export function buttonClass(variant: ButtonVariant = "primary", size: ButtonSize = "lg", extra?: string) {
  return cn(buttonBase, buttonVariant[variant], buttonSize[size], extra);
}

/** AI 요약 문장 끝 출처 아이콘(Lucide square-arrow-out-up-right 12px, #73777D)의 누르는 칸 */
export const citationClass =
  "relative ml-0.5 inline-flex size-4 align-[-1px] items-center justify-center rounded-sm text-[#73777D] after:absolute after:-inset-3 active:bg-link-soft";

export function Button({
  variant = "primary",
  size = "lg",
  className,
  ...props
}: ComponentProps<"button"> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <button type="button" className={buttonClass(variant, size, className)} {...props} />;
}

export function ButtonLink({
  variant = "primary",
  size = "lg",
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}

/**
 * 산업 선택 칩 (v1.7: 100×46, 반경 4, 테두리·그림자 없음).
 * 기본은 종이색 배경·차콜 14 Regular, 선택형은 차콜 배경·종이색 14 Medium (Figma CHIP 476:961 처럼 ✓ 없음, 선택 상태는 aria-pressed)
 */
export function Chip({
  selected,
  children,
  className,
  on = "surface",
  ...props
}: ComponentProps<"button"> & {
  selected: boolean;
  /** 칩이 놓인 배경. 흰 패널 위면 surface(종이색 칩), 종이색 화면 위면 paper(흰 칩) */
  on?: "surface" | "paper";
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        "touch-48 h-[46px] whitespace-nowrap rounded-sm px-3 transition-colors",
        selected
          ? "bg-inverse t-label-md text-paper active:bg-action-pressed"
          : cn("t-body-sm text-ink active:bg-surface", on === "paper" ? "bg-card shadow-default" : "bg-paper"),
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

/** 토글 (v1.7 컴포넌트 실측 60×28, 반경 14, 손잡이 18, 안쪽 4px). 터치 영역은 48px 이상 */
export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="flex h-12 w-16 items-center justify-center"
    >
      {/* 트랙 60×28, 손잡이 18px. 안쪽 4px 에서 오른쪽 끝(38px)까지만 움직인다 */}
      <span
        aria-hidden
        className={cn(
          "relative block h-7 w-[60px] shrink-0 rounded-[14px] transition-colors",
          checked ? "bg-action" : "bg-neutral-300",
        )}
      >
        <span
          className={cn(
            "absolute top-[5px] left-0 block size-[18px] rounded-full bg-white shadow-default transition-transform duration-150",
            checked ? "translate-x-[38px]" : "translate-x-1",
          )}
        />
      </span>
    </button>
  );
}

/**
 * 사실·분석·전망 태그 (v1.7: 높이 22, 좌우 6·상하 2, 반경 4, 12/500/18, 테두리 없음).
 * 기본은 흰색, 전망은 강조(노란색). 흰 카드 위에서는 on="surface" 로 종이색 배경을 쓴다.
 */
export function LabelTag({
  label,
  className,
  on = "paper",
}: {
  label: ClaimLabel;
  className?: string;
  /** 태그가 놓인 배경. 흰 카드 위면 surface */
  on?: "paper" | "surface";
}) {
  const tone = label === "forecast" ? "bg-highlight" : on === "surface" ? "bg-paper" : "bg-surface";
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center whitespace-nowrap rounded-sm px-2 t-label-sm text-ink",
        tone,
        className,
      )}
    >
      {LABEL_TEXT[label]}
    </span>
  );
}

/** 'AI 요약' 표시 (PRD 8장) */
export function AiBadge({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex h-[22px] shrink-0 items-center gap-1 whitespace-nowrap rounded-sm bg-highlight-soft px-2 t-label-sm text-ink", className)}>
      <Sparkles aria-hidden size={12} />
      AI 요약
    </span>
  );
}

/** 근거 번호 [3][4] */
export function SourceRefs({ numbers }: { numbers: number[] }) {
  if (numbers.length === 0) return null;
  return (
    <span className="ml-1 whitespace-nowrap t-label-sm text-link" aria-label={`근거 기사 ${numbers.join(", ")}번`}>
      {numbers.map((n) => `[${n}]`).join("")}
    </span>
  );
}

/**
 * 액션 가이드 (Figma GUIDE_Action 454:75, v1.18): 24×4 코발트 직각 마커 + 12px 간격 + heading/xsmall 18/700/26 차콜 문구.
 * 다음 행동을 해야 하는 영역이나 산업·섹션 소제목의 시작점에 둔다.
 */
export function ActionGuide({
  children,
  marker = true,
  as: Tag = "h2",
  id,
  className,
}: {
  children: ReactNode;
  marker?: boolean;
  as?: "h1" | "h2" | "h3" | "p";
  id?: string;
  className?: string;
}) {
  return (
    <Tag id={id} className={cn("flex min-h-[26px] items-center gap-3 t-heading-xs text-ink", className)}>
      {marker && <span aria-hidden className="block h-1 w-6 shrink-0 bg-link" />}
      <span className="min-w-0">{children}</span>
    </Tag>
  );
}

/** 소제목 행 (소제목 슬롯): 왼쪽 액션 가이드, 오른쪽 선택적 버튼 */
export function SectionTitle({
  children,
  aside,
  marker = true,
  as,
  id,
  className,
}: {
  children: ReactNode;
  aside?: ReactNode;
  marker?: boolean;
  as?: "h1" | "h2" | "h3" | "p";
  id?: string;
  className?: string;
}) {
  return (
    <div className={cn("relative flex items-center justify-between gap-3", className)}>
      <ActionGuide marker={marker} id={id} as={as}>
        {children}
      </ActionGuide>
      {aside}
    </div>
  );
}

/** 소제목 오른쪽 코발트 액션 (레이블 + 24px 아이콘, 간격 8px). 예: '월별 흐름' */
export const sectionActionClass = "touch-48 flex shrink-0 items-center gap-1 t-label-sm text-link active:text-link-pressed";

/**
 * 드롭다운 (v1.7: 353×52, 모서리 8, 좌우 16, 흰 배경 + 기본 그림자, 오른쪽 20px chevron-down).
 * 눌렀을 때 바텀시트 등을 여는 버튼으로 쓴다.
 */
export function Dropdown({
  value,
  label,
  className,
  ...props
}: ComponentProps<"button"> & { value: ReactNode; label: string }) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      className={cn(
        "flex h-[52px] w-full items-center justify-between gap-3 rounded-md bg-card px-4 t-label-lg text-ink shadow-default active:bg-surface",
        className,
      )}
      {...props}
    >
      <span className="min-w-0 truncate">
        <span className="sr-only">{label}: </span>
        {value}
      </span>
      <ChevronDown aria-hidden size={20} className="shrink-0" />
    </button>
  );
}

/**
 * 제목 + 패널 (소제목 슬롯 '제목 + 패널' 변형): 흰 컨테이너, 패딩 16, 제목 행과 패널 사이 24,
 * 노란 하이라이트 제목과 오른쪽 코발트 기사 수.
 */
export function TitlePanel({
  title,
  count,
  children,
  className,
}: {
  title: ReactNode;
  count?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-6 rounded-md bg-card p-4 shadow-default", className)}>
      <div className="flex items-start justify-between gap-3">
        <h3 className="min-w-0 t-heading-md tracking-[-0.01em]">
          {title}
        </h3>
        {count !== undefined && <span className="shrink-0 pt-1 t-label-md text-link">{count}</span>}
      </div>
      <div className="flex flex-col gap-2">{children}</div>
    </div>
  );
}

/** 내용 구분선 1px (#CCCCCC) */
export function Divider({ className }: { className?: string }) {
  return <hr className={cn("border-0 border-t border-line", className)} />;
}

/** 빈 상태·안내 문구 */
export function Notice({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("rounded-md bg-card px-4 py-5 text-center t-body-sm text-ink-2 shadow-default", className)}>{children}</p>;
}

/*
 * ─── Figma 개별 컴포넌트 (TREND DIG / Components v1.2, 디자인 시스템 v1.18 §12) ───
 * 화면 작업은 아래 부품을 먼저 쓴다. 노드 ID 는 Figma 원본.
 */

export type TagTone = "default" | "gray" | "highlight";

/** TAG (476:905): 좌우 6·상하 2, 모서리 4, label/small 12/500/18 차콜. default 흰색 · gray 종이색 · highlight 노랑 */
export function Tag({ children, tone = "default", className }: { children: ReactNode; tone?: TagTone; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 h-6 items-center whitespace-nowrap rounded-sm px-2 t-label-sm text-ink",
        tone === "highlight" ? "bg-highlight" : tone === "gray" ? "bg-paper" : "bg-card",
        className,
      )}
    >
      {children}
    </span>
  );
}

/**
 * NEWS_SummaryCard (1478:15178): 안쪽 12, 줄 간격 12, 모서리 8.
 * default(476:911) 종이색 바탕 + 흰 태그 / white(1478:15179) 흰 바탕 + 기본 그림자 + 종이색 태그.
 * 첫 줄 '태그 · 매체·날짜(12/400 보조색)' 와 오른쪽 '원문'(12/700 코발트) 또는 아이콘, 제목 heading/xsmall 18, 설명 body/small 14.
 * 카드 전체가 링크다(href). 링크 안에 링크를 두지 않도록 right 는 글자·아이콘만 넣는다.
 */
export function NewsSummaryCard({
  tone = "white",
  tag,
  tagTone,
  meta,
  right,
  title,
  description,
  descriptionClamp = 1,
  className,
  titleAs: TitleTag = "h3",
}: {
  tone?: "default" | "white";
  tag?: ReactNode;
  tagTone?: TagTone;
  meta?: ReactNode;
  right?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** 설명 줄 수 제한 (0 이면 제한 없음) */
  descriptionClamp?: 0 | 1 | 2 | 3;
  className?: string;
  titleAs?: "h2" | "h3" | "h4" | "span";
}) {
  const clamp = { 0: "", 1: "line-clamp-1", 2: "line-clamp-2", 3: "line-clamp-3" }[descriptionClamp];
  return (
    <div
      className={cn(
        "flex w-full flex-col items-start gap-3 rounded-md p-3",
        tone === "white" ? "bg-card shadow-default" : "bg-paper",
        className,
      )}
    >
      {(tag || meta || right) && (
        <div className="flex w-full items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            {tag && <Tag tone={tagTone ?? (tone === "white" ? "gray" : "default")}>{tag}</Tag>}
            {meta && <span className="truncate t-meta text-ink-2">{meta}</span>}
          </div>
          {right && <span className="flex shrink-0 items-center t-label-sm font-bold text-link">{right}</span>}
        </div>
      )}
      <TitleTag className="w-full t-heading-xs tracking-[-0.01em] text-ink">{title}</TitleTag>
      {description && <p className={cn("w-full t-body-sm text-ink", clamp)}>{description}</p>}
    </div>
  );
}

/** TITLE_Text (1826:25780): 왼쪽 heading/small 20/700/32 제목, 오른쪽 선택 요소. 파랑 변형은 tone="link" */
/**
 * NEWS_Summary · 타이틀 작게 (Figma 2129:34796, v1.22): 흰 바탕·그림자, 안쪽 16, 줄 사이 24.
 * 제목 heading/small 20 한 줄(최대 276) 아래 5px 노란 형광펜 줄, 오른쪽 끝에 날짜(12) 또는 'N 뉴스'(코발트), 아래 설명 12.
 */
export function HighlightNewsCard({
  title,
  meta,
  metaTone = "date",
  description,
  className,
  titleAs: TitleTag = "h3",
}: {
  title: ReactNode;
  meta?: ReactNode;
  /** date: 회색 날짜 · count: 코발트 'N 뉴스' */
  metaTone?: "date" | "count";
  description?: ReactNode;
  className?: string;
  titleAs?: "h2" | "h3" | "h4" | "span";
}) {
  return (
    <div className={cn("flex w-full flex-col items-start gap-6 bg-card p-4 shadow-default", className)}>
      <div className="flex w-full items-center justify-between gap-3">
        <span className="flex min-w-0 max-w-[276px] flex-col">
          <TitleTag className="truncate t-heading-sm text-ink">{title}</TitleTag>
          <span aria-hidden className="h-[5px] w-full bg-highlight mix-blend-multiply" />
        </span>
        {meta && (
          <span className={cn("shrink-0 t-label-sm", metaTone === "count" ? "text-link" : "font-normal text-ink-2")}>{meta}</span>
        )}
      </div>
      {description && <p className="w-full line-clamp-2 t-caption text-ink">{description}</p>}
    </div>
  );
}

export function TitleText({
  children,
  aside,
  as: Tag = "h2",
  id,
  tone = "ink",
  className,
}: {
  children: ReactNode;
  aside?: ReactNode;
  as?: "h1" | "h2" | "h3" | "p";
  id?: string;
  tone?: "ink" | "link";
  className?: string;
}) {
  return (
    <div className={cn("flex w-full items-center justify-between gap-3", className)}>
      <Tag id={id} className={cn("min-w-0 t-heading-md", tone === "link" ? "text-link" : "text-ink")}>
        {children}
      </Tag>
      {aside}
    </div>
  );
}

/** BTN_MonthlyFlow (747:2253): 코발트 label/small 12/500 글자 + 24px 아이콘(기본 chevron-right), 간격 8. 링크·버튼 겉모습 */
export const flowLinkClass = "touch-48 flex shrink-0 items-center justify-end gap-0.5 t-label-sm text-link active:text-link-pressed";
