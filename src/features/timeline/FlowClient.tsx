"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Button, Chip } from "@/components/ui";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { ScrapButton } from "@/components/ui/ScrapButton";
import { cn } from "@/lib/utils";
import { readFlowPosition, saveFlowPosition, useFlowPosition } from "@/store/flowPosition";
import type { TimelineEventItem } from "@/types/domain";

function currentPath(pathname: string, search: string) {
  return search ? `${pathname}?${search}` : pathname;
}

/** 돌아왔을 때 스크롤 위치를 되살린다 */
export function ScrollRestorer() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  useEffect(() => {
    const pos = readFlowPosition();
    if (pos.path === currentPath(pathname, search) && pos.scrollY > 0) {
      window.scrollTo({ top: pos.scrollY });
    }
  }, [pathname, search]);
  return null;
}

/** 사건 카드. 마지막으로 연 사건은 "방금 본 사건"으로 표시한다 (색 + 글자) */
export function EventCard({
  event,
  monthText,
  basisDate,
}: {
  event: TimelineEventItem;
  monthText: string;
  basisDate: string | null;
}) {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const pos = useFlowPosition();
  const selected = pos?.selectedEventId === event.id && pos.path === currentPath(pathname, search);

  return (
    <div
      className={cn(
        "flex items-stretch bg-surface shadow-default",
        selected && "ring-2 ring-inset ring-link",
      )}
    >
      <Link
        href={`/events/${event.id}`}
        aria-current={selected ? "true" : undefined}
        onClick={() =>
          saveFlowPosition({ path: currentPath(pathname, search), scrollY: window.scrollY, selectedEventId: event.id })
        }
        className="flex min-w-0 flex-1 flex-col gap-1 py-4 pl-4 active:opacity-70"
      >
        {selected && <span className="t-label-sm text-link">방금 본 사건</span>}
        <span className="t-label-lg">{event.title}</span>
        <span className="flex items-center t-label-md text-link">
          사건 흐름 · 기사 {event.articleCount}건 <ChevronRight aria-hidden size={16} />
        </span>
      </Link>
      <ScrapButton
        className="self-center"
        content={{
          kind: "event",
          key: `event:${event.id}`,
          title: event.title,
          body: null,
          meta: `2026년 ${monthText}`,
          eventId: event.id,
          articleId: null,
          url: null,
          basisDate,
          aiSummary: false,
          sources: [],
        }}
      />
    </div>
  );
}

/** 한 달에 3개를 넘는 사건은 "더 보기"로 펼친다 */
export function MoreEvents({ count, children }: { count: number; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  if (open) return <>{children}</>;
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      aria-expanded={false}
      className="flex h-12 items-center justify-center gap-1 rounded-md bg-surface t-label-md text-ink-2 active:bg-neutral-200"
    >
      더 보기 ({count}건) <ChevronDown aria-hidden size={16} />
    </button>
  );
}

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);
const pad = (m: number) => String(m).padStart(2, "0");

/** 04-1 기간 선택: 2026년 안에서 달을 고르면 첫 달~마지막 달 사이 사건만 보여준다 */
export function PeriodPicker({ from, to, label }: { from: string | null; to: string | null; label: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);
  const initial = () => {
    if (!from || !to) return [] as number[];
    const a = Number(from.slice(5)), b = Number(to.slice(5));
    return MONTHS.filter((m) => m >= a && m <= b);
  };
  const [picked, setPicked] = useState<number[]>(initial);

  function apply() {
    const next = new URLSearchParams(params.toString());
    if (picked.length === 0) {
      next.delete("from");
      next.delete("to");
    } else {
      next.set("from", `2026-${pad(Math.min(...picked))}`);
      next.set("to", `2026-${pad(Math.max(...picked))}`);
    }
    setOpen(false);
    router.replace(`${pathname}?${next.toString()}`);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setPicked(initial());
          setOpen(true);
        }}
        className="touch-48 flex h-11 items-center gap-1 rounded-md bg-surface px-3 t-label-md shadow-default active:bg-neutral-200"
        aria-haspopup="dialog"
      >
        {label}
        <ChevronDown aria-hidden size={16} />
        <span className="sr-only">기간 바꾸기</span>
      </button>
      <BottomSheet open={open} onClose={() => setOpen(false)} title="기간 선택">
        <p className="mb-2 t-label-md text-ink-2">년도</p>
        <p className="mb-5 t-body-md">2026년 <span className="t-caption text-ink-3">(MVP 는 2026년만 볼 수 있어요)</span></p>
        <p className="mb-2 t-label-md text-ink-2">월 (여러 개 선택 가능)</p>
        <div className="grid grid-cols-4 gap-2">
          {MONTHS.map((m) => (
            <Chip
              key={m}
              selected={picked.includes(m)}
              onClick={() => setPicked((p) => (p.includes(m) ? p.filter((x) => x !== m) : [...p, m]))}
              className="h-11 px-0"
            >
              {m}월
            </Chip>
          ))}
        </div>
        <p className="mt-3 t-caption text-ink-3">고른 달 중 첫 달부터 마지막 달까지 보여줘요. 아무것도 고르지 않으면 한 해 전체예요.</p>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <Button variant="secondary" size="md" onClick={() => setOpen(false)}>
            취소
          </Button>
          <Button size="md" onClick={apply}>
            적용
          </Button>
        </div>
      </BottomSheet>
    </>
  );
}
