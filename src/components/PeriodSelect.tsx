"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { normalizeRange, periodMonths, PERIOD_END, PERIOD_START } from "@/lib/flow";

const MONTHS = periodMonths();
const label = (m: string) => `${m.slice(0, 4)}년 ${Number(m.slice(5, 7))}월`;

/**
 * 기간 선택 (드롭다운 두 개: 시작 달 · 끝 달).
 * 서비스 기간 2025년 1월 – 2026년 12월 안에서 고른다. 고르면 주소의 from·to 가 바뀌고 화면이 다시 그려진다.
 * 시작이 끝보다 늦으면 서로 바꿔 적용한다.
 */
export function PeriodSelect({ from, to }: { from: string | null; to: string | null }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const start = from ?? PERIOD_START;
  const end = to ?? PERIOD_END;
  const whole = !from && !to;

  function apply(nextFrom: string, nextTo: string) {
    const r = normalizeRange(nextFrom, nextTo);
    const p = new URLSearchParams(params.toString());
    if (r.from === PERIOD_START && r.to === PERIOD_END) {
      p.delete("from");
      p.delete("to");
    } else {
      p.set("from", r.from!);
      p.set("to", r.to!);
    }
    const qs = p.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname);
  }

  const selectClass =
    "h-12 min-w-0 flex-1 rounded-md border border-line bg-surface px-3 t-label-md text-ink shadow-default";

  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 flex w-full items-center justify-between t-label-md text-ink-2">
        기간
        {!whole && (
          <button
            type="button"
            onClick={() => apply(PERIOD_START, PERIOD_END)}
            className="touch-48 t-label-sm text-link"
          >
            전체 기간으로
          </button>
        )}
      </legend>
      <div className="flex items-center gap-2">
        <label className="sr-only" htmlFor="period-from">
          시작 달
        </label>
        <select id="period-from" value={start} onChange={(e) => apply(e.target.value, end)} className={selectClass}>
          {MONTHS.map((m) => (
            <option key={m} value={m}>
              {label(m)}
            </option>
          ))}
        </select>
        <span aria-hidden className="t-label-md text-ink-3">
          –
        </span>
        <label className="sr-only" htmlFor="period-to">
          끝 달
        </label>
        <select id="period-to" value={end} onChange={(e) => apply(start, e.target.value)} className={selectClass}>
          {MONTHS.map((m) => (
            <option key={m} value={m}>
              {label(m)}
            </option>
          ))}
        </select>
      </div>
    </fieldset>
  );
}
