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
    <Form action="/search" role="search" className="search-field flex h-[52px] items-center gap-2 rounded-md border border-line bg-surface pl-4 shadow-default">
      <Search aria-hidden size={20} className="shrink-0 text-ink-3" />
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
        placeholder="키워드로 기사 찾기 (예: 삼성)"
        className="h-full min-w-0 flex-1 bg-transparent t-body-md outline-none placeholder:text-ink-3"
      />
      {industryId && <input type="hidden" name="industry" value={industryId} />}
      {allIndustries && <input type="hidden" name="scope" value="all" />}
      {from && <input type="hidden" name="from" value={from} />}
      {to && <input type="hidden" name="to" value={to} />}
      {year && <input type="hidden" name="year" value={year} />}
      {year && months && months.length > 0 && <input type="hidden" name="m" value={months.join(",")} />}
      <button type="submit" className="h-full shrink-0 rounded-r-md px-4 t-label-md text-link active:bg-neutral-200">
        검색
      </button>
    </Form>
  );
}
