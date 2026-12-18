"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { Search, X } from "lucide-react";
import { ArticleCard } from "@/components/ArticleCard";
import { MonthPicker, selectionLabel, type MonthSelection } from "@/components/MonthPicker";
import { Notice } from "@/components/ui";
import type { Article } from "@/types/domain";

const PAGE = 20;
const EMPTY: MonthSelection = { years: [], months: [] };

/**
 * 홈 검색 (FR-10). 키워드 + 기간(연도 1개, 월 여러 개)을 함께 쓰고,
 * 결과는 다른 화면으로 넘어가지 않고 이 아래에 보여준다.
 * 기간(연도)을 고르지 않으면 검색하지 않고 안내한다.
 * 검색 전에는 children(홈 내용)을 보여주고, 검색하면 그 자리에 결과를 보여준다.
 * 산업을 바꾸면 부모가 key 로 새로 만들어 검색이 초기화된다.
 */
export function HomeSearch({
  industryId,
  industryName,
  children,
  returnPath = "/home",
  leading,
}: {
  industryId: string | null;
  industryName: string;
  children: ReactNode;
  /** 결과 기사를 열었다가 돌아올 화면 */
  returnPath?: string;
  /** 검색창 위에 같은 그룹(간격 12px)으로 둘 요소. 예: 산업 드롭다운 */
  leading?: ReactNode;
}) {
  const [q, setQ] = useState("");
  const [period, setPeriod] = useState<MonthSelection>(EMPTY);
  const [needPeriod, setNeedPeriod] = useState(false);
  const [active, setActive] = useState<null | { q: string; period: MonthSelection }>(null);
  const [results, setResults] = useState<Article[] | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [shown, setShown] = useState(PAGE);
  const requestId = useRef(0);

  async function run(keyword: string, sel: MonthSelection) {
    // 기간을 고르지 않으면 검색하지 않는다
    if (sel.years.length === 0) {
      setNeedPeriod(true);
      return;
    }
    setNeedPeriod(false);
    const id = ++requestId.current;
    const trimmed = keyword.trim();
    setActive({ q: trimmed, period: sel });
    setStatus("loading");
    setShown(PAGE);
    const params = new URLSearchParams();
    if (trimmed) params.set("q", trimmed);
    if (industryId) params.set("industryId", industryId);
    else params.set("scope", "all");
    params.set("year", sel.years.join(","));
    if (sel.months.length) params.set("m", sel.months.join(","));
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
    setPeriod(EMPTY);
    setNeedPeriod(false);
    setActive(null);
    setResults(null);
    setStatus("idle");
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void run(q, period);
  }

  return (
    <>
      <form onSubmit={onSubmit} role="search" className="flex flex-col gap-3">
        {leading}
        <div className="search-field flex h-[52px] items-center gap-3 rounded-md bg-surface pl-4 shadow-default">
          <label className="sr-only" htmlFor="home-q">
            키워드 검색
          </label>
          <input
            id="home-q"
            type="search"
            value={q}
            maxLength={50}
            onChange={(e) => setQ(e.target.value)}
            placeholder={`${industryName} 안에서 키워드 검색`}
            className="h-full min-w-0 flex-1 bg-transparent t-body-md outline-none placeholder:text-ink-2"
          />
          <button type="submit" aria-label="검색" className="flex h-full w-14 shrink-0 items-center justify-center rounded-r-md text-ink active:text-action-pressed">
            <Search aria-hidden size={24} />
          </button>
        </div>
        <MonthPicker
          value={period}
          invalid={needPeriod}
          placeholder="기간 선택 (연도·월) · 필수"
          onApply={(next) => {
            setPeriod(next);
            // 이미 검색 중이면 바뀐 기간으로 다시 찾는다
            if (active || next.years.length) void run(q, next);
          }}
        />
        {needPeriod && (
          <p role="alert" className="t-caption text-ink">
            검색하려면 기간(연도)을 먼저 골라 주세요.
          </p>
        )}
      </form>

      {active ? (
        <section className="flex flex-col gap-3" aria-labelledby="home-search-title" aria-busy={status === "loading"}>
          <div className="flex items-center justify-between gap-2">
            <h2 id="home-search-title" className="t-label-md text-ink-2" aria-live="polite">
              {active.q ? `‘${active.q}’ · ` : ""}
              {selectionLabel(active.period)} · {industryName}
              {status === "idle" && results ? ` 기사 ${results.length}건` : ""}
            </h2>
            <button type="button" onClick={clear} className="touch-48 flex shrink-0 items-center gap-1 t-label-md text-link">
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
                <ul className="flex flex-col gap-3">
                  {results.slice(0, shown).map((a) => (
                    <li key={a.id}>
                      <ArticleCard article={a} from={returnPath} />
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
