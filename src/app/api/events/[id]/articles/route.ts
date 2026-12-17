import type { NextRequest } from "next/server";
import { getEventArticles } from "@/services/repository";
import { notFound } from "@/lib/http";

export async function GET(req: NextRequest, ctx: RouteContext<"/api/events/[id]/articles">) {
  const { id } = await ctx.params;
  // month=1 이면 "n월 기사만 보기" (사건이 속한 달의 기사만)
  const onlyMonth = req.nextUrl.searchParams.get("month") === "1";
  const list = await getEventArticles(id, onlyMonth);
  if (!list) return notFound("사건");
  return Response.json({
    eventId: id,
    articles: list.map(({ number, link, article, relevance }) => ({
      number,
      id: article.id,
      title: article.title,
      publisher: article.publisher,
      publishedAt: article.publishedAt,
      url: article.url,
      label: article.label,
      relationType: link.isDirect ? "direct" : "related",
      relevanceNote: relevance,
    })),
  });
}
