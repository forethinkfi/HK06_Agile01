import { getHighlights, getIndustry } from "@/services/repository";
import { notFound } from "@/lib/http";

export async function GET(_req: Request, ctx: RouteContext<"/api/industries/[id]/highlights">) {
  const { id } = await ctx.params;
  if (!(await getIndustry(id))) return notFound("산업");
  // MVP 는 2026년 한 해(period=2026)만 있다
  return Response.json({ industryId: id, period: "2026", items: await getHighlights(id) });
}
