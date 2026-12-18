import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/layout/PageLoading";
import { LibraryView, type EventStates } from "@/features/library/LibraryView";
import { getDataset } from "@/services/dataset";
import { ScreenView } from "@/components/analytics/Analytics";

export const metadata: Metadata = { title: "보관함" };

export default function LibraryPage() {
  return (
    <>
      <ScreenView type="library" />
      <Suspense fallback={<PageLoading />}>
        <Content />
      </Suspense>
    </>
  );
}

async function Content() {
  // 저장한 사건이 내려갔거나 정정됐는지 알려주기 위해 사건 상태만 넘긴다
  const { events } = await getDataset();
  const eventStates: EventStates = Object.fromEntries(
    events.map((e) => [e.id, { status: e.status, correctionNote: e.correctionNote }]),
  );
  return <LibraryView eventStates={eventStates} />;
}
