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

type ButtonVariant = "primary" | "cta" | "secondary" | "ghost" | "text" | "highlight";
type ButtonSize = "lg" | "md" | "sm";

const buttonBase =
  "touch-48 inline-flex items-center justify-center gap-2 rounded-md select-none transition-colors disabled:cursor-not-allowed";
const buttonVariant: Record<ButtonVariant, string> = {
  primary:
    "bg-action text-white shadow-default active:bg-action-pressed disabled:bg-action-disabled disabled:text-ink-3",
  cta: "bg-link text-white shadow-default active:bg-link-pressed disabled:bg-action-disabled disabled:text-ink-3",
  secondary: "bg-card text-ink shadow-default active:bg-surface disabled:text-ink-3",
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
 * 기본은 종이색 배경·차콜 14 Regular, 선택형은 차콜 배경·종이색 14 Medium. ✓ 로 색 없이도 구분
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
      {selected && <span aria-hidden>✓ </span>}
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
        "inline-flex h-[22px] shrink-0 items-center whitespace-nowrap rounded-sm px-1.5 py-0.5 t-label-sm text-ink",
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
    <span className={cn("inline-flex h-[22px] shrink-0 items-center gap-1 whitespace-nowrap rounded-sm bg-highlight-soft px-1.5 t-label-sm text-ink", className)}>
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
 * 액션 가이드 (v1.15 §02): 24×4 코발트 직각 마커 + 12px 간격 + 16/700/26 차콜 문구.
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
    <Tag id={id} className={cn("flex min-h-[26px] items-center gap-3 t-heading-section text-ink", className)}>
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
export const sectionActionClass = "touch-48 flex shrink-0 items-center gap-2 t-label-sm text-link active:text-link-pressed";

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
