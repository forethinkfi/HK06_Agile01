"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { Search, X } from "lucide-react";
import { ArticleCard } from "@/components/ArticleCard";
import { Notice } from "@/components/ui";
import { PERIOD_END, PERIOD_START } from "@/lib/flow";
import type { Article } from "@/types/domain";

const YEARS = Array.from(
  { length: Number(PERIOD_END.slice(0, 4)) - Number(PERIOD_START.slice(0, 4)) + 1 },
  (_, i) => String(Number(PERIOD_START.slice(0, 4)) + i),
);
const MONTHS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0"));
const PAGE = 20;

/** 연도·월 선택을 검색 기간(from·to)으로 바꾼다. 월은 연도를 골라야 고를 수 있다 */
function toRange(year: string, month: string): { from: string; to: string } | null {
  if (!year) return null;
  if (!month) return { from: `${year}-01`, to: `${year}-12` };
  return { from: `${year}-${month}`, to: `${year}-${month}` };
}

/**
 * 홈 검색 (FR-10). 키워드와 연도·월 드롭다운을 함께 쓰고, 결과는 다른 화면으로 넘어가지 않고 이 아래에 보여준다.
 * 검색 전에는 children(홈 내용)을 보여주고, 검색하면 그 자리에 결과를 보여준다.
 * 산업을 바꾸면 부모가 key 로 새로 만들어 검색이 초기화된다.
 */
export function HomeSearch({
  industryId,
  industryName,
  children,
}: {
  industryId: string | null;
  industryName: string;
  children: ReactNode;
}) {
  const [q, setQ] = useState("");
  const [year, setYear] = useState("");
  const [month, setMonth] = useState("");
  const [active, setActive] = useState<null | { q: string; year: string; month: string }>(null);
  const [results, setResults] = useState<Article[] | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [shown, setShown] = useState(PAGE);
  const requestId = useRef(0);

  async function run(next: { q: string; year: string; month: string }) {
    const keyword = next.q.trim();
    const range = toRange(next.year, next.month);
    if (!keyword && !range) {
      clear();
      return;
    }
    const id = ++requestId.current;
    setActive({ ...next, q: keyword });
    setStatus("loading");
    setShown(PAGE);
    const params = new URLSearchParams();
    if (keyword) params.set("q", keyword);
    if (industryId) params.set("industryId", industryId);
    else params.set("scope", "all");
    if (range) {
      params.set("from", range.from);
      params.set("to", range.to);
    }
    try {
      const res = await fetch(`/api/search?${params.toString()}`);
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as { articles: Article[] };
      if (id !== requestId.current) return; // 더 늦게 보낸 검색이 있으면 무시
      setResults(data.articles);
      setStatus("idle");
    } catch {
      if (id !== requestId.current) return;
      setStatus("error");
    }
  }

  function clear() {
    requestId.current++;
    setQ("");
    setYear("");
    setMonth("");
    setActive(null);
    setResults(null);
    setStatus("idle");
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void run({ q, year, month });
  }

  const selectClass =
    "h-12 min-w-0 flex-1 rounded-md border border-line bg-surface px-3 t-label-md text-ink shadow-default disabled:text-ink-3";
  const periodText = active?.year
    ? `${active.year}년${active.month ? ` ${Number(active.month)}월` : ""}`
    : "전체 기간";

  return (
    <>
      <form onSubmit={onSubmit} role="search" className="flex flex-col gap-2">
        <div className="flex h-[52px] items-center gap-2 rounded-md border border-line bg-surface pl-4 shadow-default">
          <Search aria-hidden size={20} className="shrink-0 text-ink-3" />
          <label className="sr-only" htmlFor="home-q">
            키워드 검색
          </label>
          <input
            id="home-q"
            type="search"
            value={q}
            maxLength={50}
            onChange={(e) => setQ(e.target.value)}
            placeholder="키워드로 기사 찾기 (예: 삼성)"
            className="h-full min-w-0 flex-1 bg-transparent t-body-md outline-none placeholder:text-ink-3"
          />
          <button type="submit" className="h-full shrink-0 rounded-r-md px-4 t-label-md text-link active:bg-neutral-200">
            검색
          </button>
        </div>
        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor="home-year">
            연도
          </label>
          <select
            id="home-year"
            value={year}
            onChange={(e) => {
              const y = e.target.value;
              setYear(y);
              const m = y ? month : "";
              setMonth(m);
              if (active || q.trim()) void run({ q, year: y, month: m });
            }}
            className={selectClass}
          >
            <option value="">전체 연도</option>
            {YEARS.map((y) => (
              <option key={y} value={y}>
                {y}년
              </option>
            ))}
          </select>
          <label className="sr-only" htmlFor="home-month">
            월
          </label>
          <select
            id="home-month"
            value={month}
            disabled={!year}
            onChange={(e) => {
              setMonth(e.target.value);
              void run({ q, year, month: e.target.value });
            }}
            className={selectClass}
          >
            <option value="">{year ? "전체 월" : "연도를 먼저 골라요"}</option>
            {MONTHS.map((m) => (
              <option key={m} value={m}>
                {Number(m)}월
              </option>
            ))}
          </select>
        </div>
      </form>

      {active ? (
        <section className="flex flex-col gap-3" aria-labelledby="home-search-title" aria-busy={status === "loading"}>
          <div className="flex items-center justify-between gap-2">
            <h2 id="home-search-title" className="t-label-md text-ink-2" aria-live="polite">
              {active.q ? `‘${active.q}’ · ` : ""}
              {periodText} · {industryName}
              {status === "idle" && results ? ` 기사 ${results.length}건` : ""}
            </h2>
            <button
              type="button"
              onClick={clear}
              className="touch-48 flex shrink-0 items-center gap-1 t-label-md text-link"
            >
              <X aria-hidden size={16} /> 검색 지우기
            </button>
          </div>
          {status === "loading" ? (
            <Notice>찾는 중이에요</Notice>
          ) : status === "error" ? (
            <Notice>검색하지 못했어요. 잠시 뒤 다시 시도해 주세요.</Notice>
          ) : results && results.length === 0 ? (
            <Notice>결과가 없어요. 다른 키워드나 기간으로 찾아보세요.</Notice>
          ) : (
            results && (
              <>
                <ul className="flex flex-col gap-px">
                  {results.slice(0, shown).map((a) => (
                    <li key={a.id}>
                      <ArticleCard article={a} from="/" />
                    </li>
                  ))}
                </ul>
                {results.length > shown && (
                  <button
                    type="button"
                    onClick={() => setShown((n) => n + PAGE)}
                    className="h-12 rounded-md bg-surface t-label-md text-ink-2 active:bg-neutral-200"
                  >
                    더 보기 ({results.length - shown}건 남음)
                  </button>
                )}
              </>
            )
          )}
        </section>
      ) : (
        children
      )}
    </>
  );
}
