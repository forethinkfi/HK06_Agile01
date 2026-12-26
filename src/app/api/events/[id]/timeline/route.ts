import { getEventDetail } from "@/services/repository";
import { notFound } from "@/lib/http";
import { timelineSteps } from "@/lib/eventSteps";

/** 보관함 저장 사건 카드를 누르면 펼쳐 보이는 현재 타임라인 */
export async function GET(_req: Request, ctx: RouteContext<"/api/events/[id]/timeline">) {
  const { id } = await ctx.params;
  const detail = await getEventDetail(id);
  if (!detail) return notFound("사건");
  return Response.json({ steps: timelineSteps(detail) });
}
