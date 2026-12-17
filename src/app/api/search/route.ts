import type { NextRequest } from "next/server";
import { search } from "@/services/repository";
import { badRequest } from "@/lib/http";

const MAX_QUERY = 50;

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const q = (params.get("q") ?? "").trim();
  if (q.length > MAX_QUERY) return badRequest(`검색어는 ${MAX_QUERY}자까지 입력할 수 있어요.`);
  const scope = params.get("scope") === "all" ? "all" : "industry";
  const industryId = scope === "all" ? null : params.get("industryId") ?? "semiconductor";
  const articles = q ? await search(q, industryId) : [];
  return Response.json({ q, scope, industryId, articles });
}
