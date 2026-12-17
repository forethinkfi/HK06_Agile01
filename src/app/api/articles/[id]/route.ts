import { getArticleDetail } from "@/services/repository";
import { notFound } from "@/lib/http";

export async function GET(_req: Request, ctx: RouteContext<"/api/articles/[id]">) {
  const { id } = await ctx.params;
  const detail = await getArticleDetail(id);
  if (!detail) return notFound("기사");
  return Response.json({ ...detail.article, eventIds: detail.events.map((e) => e.id) });
}
