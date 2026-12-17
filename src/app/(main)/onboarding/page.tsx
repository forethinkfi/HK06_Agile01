import type { Metadata } from "next";
import { Suspense } from "react";
import { OnboardingView } from "@/features/onboarding/OnboardingView";
import { listIndustries } from "@/services/repository";
import { PageLoading } from "@/components/layout/PageLoading";

export const metadata: Metadata = { title: "관심 설정" };

export default function OnboardingPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <Content />
    </Suspense>
  );
}

async function Content() {
  return <OnboardingView industries={await listIndustries()} />;
}
