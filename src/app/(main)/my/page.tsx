import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/layout/PageLoading";
import { MyView } from "@/features/my/MyView";
import { listIndustries } from "@/services/repository";
import { gtmId } from "@/lib/gtm";
import { ScreenView } from "@/components/analytics/Analytics";

export const metadata: Metadata = { title: "내 설정" };

export default function MyPage() {
  return (
    <>
      <ScreenView type="my" />
      <Suspense fallback={<PageLoading />}>
        <Content />
      </Suspense>
    </>
  );
}

async function Content() {
  return <MyView industries={await listIndustries()} analytics={gtmId() !== null} />;
}
