import { getRelated } from "@/services/repository";
import { notFound } from "@/lib/http";

export async function GET(_req: Request, ctx: RouteContext<"/api/events/[id]/related">) {
  const { id } = await ctx.params;
  const related = await getRelated(id);
  if (!related) return notFound("사건");
  return Response.json({
    eventId: id,
    groups: related.groups.map((g) => ({
      title: g.title,
      description: g.description,
      articles: g.articles.map(({ id, title, publisher, publishedAt, url, label }) => ({
        id, title, publisher, publishedAt, url, label,
      })),
    })),
  });
}
