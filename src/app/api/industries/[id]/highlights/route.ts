import { getHighlights, getIndustry } from "@/services/repository";
import { notFound } from "@/lib/http";

export async function GET(_req: Request, ctx: RouteContext<"/api/industries/[id]/highlights">) {
  const { id } = await ctx.params;
  if (!(await getIndustry(id))) return notFound("산업");
  return Response.json({ industryId: id, period: "2025-01..2026-12", items: await getHighlights(id) });
}
