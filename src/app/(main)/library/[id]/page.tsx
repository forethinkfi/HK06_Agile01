import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/layout/PageLoading";
import { ScreenView } from "@/components/analytics/Analytics";
import { LibraryItemView } from "@/features/library/LibraryItemView";
import type { EventStates } from "@/features/library/LibraryView";
import { getDataset } from "@/services/dataset";

export const metadata: Metadata = { title: "저장 자료" };

/** 23 저장 자료 상세 (이동준 MVP). 스크랩은 이 기기에 있어 화면에서 찾는다. 주소: /library/{스크랩 id} */
export default function LibraryItemPage({ params }: PageProps<"/library/[id]">) {
  return (
    <>
      <ScreenView type="library" />
      <Suspense fallback={<PageLoading />}>
        <Content params={params} />
      </Suspense>
    </>
  );
}

async function Content({ params }: Pick<PageProps<"/library/[id]">, "params">) {
  const { id } = await params;
  // 저장한 사건이 내려갔거나 정정됐는지 알려주기 위해 사건 상태만 넘긴다
  const { events } = await getDataset();
  const eventStates: EventStates = Object.fromEntries(
    events.map((e) => [e.id, { status: e.status, correctionNote: e.correctionNote }]),
  );
  return <LibraryItemView id={id} eventStates={eventStates} />;
}
