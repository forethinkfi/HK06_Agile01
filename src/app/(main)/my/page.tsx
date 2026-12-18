import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/layout/PageLoading";
import { MyView } from "@/features/my/MyView";
import { listIndustries } from "@/services/repository";

export const metadata: Metadata = { title: "마이" };

export default function MyPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <Content />
    </Suspense>
  );
}

async function Content() {
  return <MyView industries={await listIndustries()} />;
}
