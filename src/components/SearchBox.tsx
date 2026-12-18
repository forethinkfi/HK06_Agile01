import Form from "next/form";
import { Search } from "lucide-react";

/** 키워드 검색창 (52px, 테두리 #CCCCCC). 기본 범위는 지금 보고 있는 산업 */
export function SearchBox({
  industryId,
  defaultValue,
  allIndustries = false,
  from,
  to,
  year,
  months,
}: {
  industryId: string | null;
  defaultValue?: string;
  allIndustries?: boolean;
  /** 고른 기간을 검색할 때도 유지 */
  from?: string | null;
  to?: string | null;
  /** 고른 연도·달(MM 목록)을 검색할 때도 유지 */
  year?: string | null;
  months?: string[];
}) {
  return (
    <Form action="/search" role="search" className="search-field flex h-[52px] items-center gap-3 rounded-md bg-surface pl-4 shadow-default">
      <label className="sr-only" htmlFor="search-q">
        키워드 검색
      </label>
      <input
        id="search-q"
        name="q"
        type="search"
        required
        maxLength={50}
        defaultValue={defaultValue}
        placeholder={allIndustries ? "전체 산업 안에서 키워드 검색" : "선택한 산업 안에서 키워드 검색"}
        className="h-full min-w-0 flex-1 bg-transparent t-body-md outline-none placeholder:text-ink-2"
      />
      {industryId && <input type="hidden" name="industry" value={industryId} />}
      {allIndustries && <input type="hidden" name="scope" value="all" />}
      {from && <input type="hidden" name="from" value={from} />}
      {to && <input type="hidden" name="to" value={to} />}
      {year && <input type="hidden" name="year" value={year} />}
      {year && months && months.length > 0 && <input type="hidden" name="m" value={months.join(",")} />}
      <button type="submit" aria-label="검색" className="flex h-full w-14 shrink-0 items-center justify-center rounded-r-md text-ink active:text-action-pressed">
            <Search aria-hidden size={24} />
          </button>
    </Form>
  );
}
