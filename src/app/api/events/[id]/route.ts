import { getEventDetail } from "@/services/repository";
import { notFound } from "@/lib/http";

export async function GET(_req: Request, ctx: RouteContext<"/api/events/[id]">) {
  const { id } = await ctx.params;
  const detail = await getEventDetail(id);
  if (!detail) return notFound("사건");
  const { event } = detail;
  return Response.json({
    id: event.id,
    industryId: event.industryId,
    title: event.title,
    description: event.description,
    occurredAt: event.occurredAt,
    datePrecision: event.datePrecision,
    reportedAt: event.reportedAt,
    basisDate: event.basisDate,
    status: event.status,
    correctionNote: event.correctionNote,
    claims: event.claims,
    timeline: event.timeline,
    outlook: event.outlook,
    articleCount: detail.articles.length,
  });
}
