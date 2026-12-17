import type { NextRequest } from "next/server";
import { search } from "@/services/repository";
import { badRequest, monthParam } from "@/lib/http";
import { normalizeRange } from "@/lib/flow";

const MAX_QUERY = 50;

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const q = (params.get("q") ?? "").trim();
  if (q.length > MAX_QUERY) return badRequest(`검색어는 ${MAX_QUERY}자까지 입력할 수 있어요.`);
  const scope = params.get("scope") === "all" ? "all" : "industry";
  const industryId = scope === "all" ? null : params.get("industryId") ?? "semiconductor";
  const from = monthParam(params.get("from"));
  const to = monthParam(params.get("to"));
  if (from === undefined || to === undefined) return badRequest("from, to 는 YYYY-MM 형식이어야 해요.");
  const range = normalizeRange(from, to);
  const articles = await search(q, industryId, range);
  return Response.json({ q, scope, industryId, ...range, articles });
}
