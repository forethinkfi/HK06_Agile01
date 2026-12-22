import type { NextRequest } from "next/server";
import { DEFAULT_INDUSTRY_ID, search } from "@/services/repository";
import { badRequest, monthParam } from "@/lib/http";
import { normalizeRange, parseMonthSelection } from "@/lib/flow";

const MAX_QUERY = 50;

/**
 * 키워드 검색 (FR-10).
 * 기간: year=2025,2026&m=01,03 (연도·달 여러 개, m 이 없으면 고른 해 전체) 또는 from·to(YYYY-MM).
 */
export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const q = (params.get("q") ?? "").trim();
  if (q.length > MAX_QUERY) return badRequest(`검색어는 ${MAX_QUERY}자까지 입력할 수 있어요.`);
  const scope = params.get("scope") === "all" ? "all" : "industry";
  const industryId = scope === "all" ? null : params.get("industryId") ?? DEFAULT_INDUSTRY_ID;
  const from = monthParam(params.get("from"));
  const to = monthParam(params.get("to"));
  if (from === undefined || to === undefined) return badRequest("from, to 는 YYYY-MM 형식이어야 해요.");
  const selection = parseMonthSelection(params.get("year"), params.get("m"));
  if (params.get("year") && !selection) return badRequest("year 는 2025–2026, m 은 01–12 를 쉼표로 이어 써요.");
  const range = { ...normalizeRange(from, to), months: selection?.list ?? null };
  const articles = await search(q, industryId, range);
  return Response.json({ q, scope, industryId, ...range, articles });
}
