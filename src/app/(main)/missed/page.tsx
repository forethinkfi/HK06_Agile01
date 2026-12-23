import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageLoading } from "@/components/layout/PageLoading";
import { ScreenView } from "@/components/analytics/Analytics";
import { IfMember } from "@/components/ui/FlowLogin";
import { MissedView } from "@/features/timeline/MissedView";
import { eventUpdates } from "@/lib/home";
import { getDataset } from "@/services/dataset";
import { getIndustryScope, inIndustry } from "@/services/repository";

export const metadata: Metadata = { title: "놓친 소식" };

/** 05 놓친 소식 전체 · 06 변동 없음 (와이어프레임 v2). 주소: /missed?industry=ai */
export default function MissedPage({ searchParams }: PageProps<"/missed">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ searchParams }: Pick<PageProps<"/missed">, "searchParams">) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;
  const industry = await getIndustryScope(one(sp.industry));
  if (!industry) notFound();
  const ds = await getDataset();
  const updates = eventUpdates(ds.events.filter((e) => inIndustry(industry.id, e.industryId)));
  return (
    <>
      <IfMember>
        <ScreenView type="missed" industryId={industry.id} />
      </IfMember>
      <MissedView industry={industry} updates={updates} />
    </>
  );
}
