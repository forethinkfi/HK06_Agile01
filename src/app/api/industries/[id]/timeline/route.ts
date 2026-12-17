import type { NextRequest } from "next/server";
import { getIndustry, getTimeline } from "@/services/repository";
import { badRequest, monthParam, notFound } from "@/lib/http";

export async function GET(req: NextRequest, ctx: RouteContext<"/api/industries/[id]/timeline">) {
  const { id } = await ctx.params;
  const from = monthParam(req.nextUrl.searchParams.get("from"));
  const to = monthParam(req.nextUrl.searchParams.get("to"));
  if (from === undefined || to === undefined) return badRequest("from, to 는 YYYY-MM 형식이어야 해요.");
  if (!(await getIndustry(id))) return notFound("산업");
  const months = await getTimeline(id, from, to);
  return Response.json({ industryId: id, from, to, months });
}
