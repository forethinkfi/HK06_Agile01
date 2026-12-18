import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { LABEL_TEXT, type ClaimLabel } from "@/types/domain";

/*
 * 공통 UI. 디자인 시스템 v1.1 기준.
 * - Hover 없음, 누를 때(active) action-pressed.
 * - 버튼·칩·기사 카드·일반 패널에는 테두리를 쓰지 않는다.
 */

type ButtonVariant = "primary" | "secondary" | "ghost" | "highlight";
type ButtonSize = "lg" | "md" | "sm";

const buttonBase =
  "touch-48 inline-flex items-center justify-center gap-2 rounded-md select-none transition-colors disabled:cursor-not-allowed";
const buttonVariant: Record<ButtonVariant, string> = {
  primary:
    "bg-action text-white shadow-default active:bg-action-pressed disabled:bg-action-disabled disabled:text-ink-3",
  secondary: "bg-surface text-ink shadow-default active:bg-neutral-200 disabled:text-ink-3",
  ghost: "text-ink-2 active:bg-neutral-200",
  /** 노란 배경 + 차콜 글자 (카카오 로그인 등). 흰 글자는 대비가 낮아 쓰지 않는다 */
  highlight: "bg-highlight text-ink shadow-default active:bg-highlight-soft",
};
const buttonSize: Record<ButtonSize, string> = {
  lg: "h-[52px] px-5 t-label-lg w-full",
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

/** 산업 선택 칩 (46px). 선택되면 차콜 배경 + ✓ 글자로 색 없이도 구분 */
export function Chip({
  selected,
  children,
  className,
  ...props
}: ComponentProps<"button"> & { selected: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        "touch-48 h-[46px] whitespace-nowrap rounded-md px-3 t-label-md shadow-default transition-colors",
        selected ? "bg-action text-white active:bg-action-pressed" : "bg-surface text-ink active:bg-neutral-200",
        className,
      )}
      {...props}
    >
      {selected && <span aria-hidden>✓ </span>}
      {children}
    </button>
  );
}

/** 토글 52×28. 터치 영역은 48px 이상 */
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
      className="flex h-12 w-14 items-center justify-center"
    >
      {/* 트랙 52×28, 손잡이 24px. 왼쪽 끝(2px)에서 오른쪽 끝(26px)까지만 움직인다 */}
      <span
        aria-hidden
        className={cn(
          "relative block h-7 w-[52px] shrink-0 rounded-full transition-colors",
          checked ? "bg-action" : "bg-neutral-300",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 left-0 block size-6 rounded-full bg-white shadow-default transition-transform duration-150",
            checked ? "translate-x-[26px]" : "translate-x-0.5",
          )}
        />
      </span>
    </button>
  );
}

/** 사실·분석·전망 라벨. 색만으로 구분하지 않도록 모양(■◆◇)과 글자를 함께 쓴다 */
const LABEL_MARK: Record<ClaimLabel, string> = { fact: "■", analysis: "◆", forecast: "◇" };
const LABEL_STYLE: Record<ClaimLabel, string> = {
  fact: "bg-inverse text-white",
  analysis: "bg-link-soft text-link",
  forecast: "bg-surface text-ink-2 ring-1 ring-inset ring-neutral-400",
};

export function LabelTag({ label, className }: { label: ClaimLabel; className?: string }) {
  return (
    <span className={cn("inline-flex h-6 shrink-0 items-center gap-1 whitespace-nowrap rounded-sm px-1.5 t-label-sm", LABEL_STYLE[label], className)}>
      <span aria-hidden className="text-[9px]">
        {LABEL_MARK[label]}
      </span>
      {LABEL_TEXT[label]}
    </span>
  );
}

/** 'AI 요약' 표시 (PRD 8장) */
export function AiBadge({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex h-6 shrink-0 items-center gap-1 whitespace-nowrap rounded-sm bg-highlight-soft px-1.5 t-label-sm text-ink", className)}>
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

export function SectionTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-3">
      <h2 className="t-heading-section">{children}</h2>
      {aside}
    </div>
  );
}

/** 빈 상태·안내 문구 */
export function Notice({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("rounded-md bg-surface px-4 py-5 text-center t-body-sm text-ink-2", className)}>{children}</p>;
}
