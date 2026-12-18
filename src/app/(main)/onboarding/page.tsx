import type { Metadata } from "next";
import { Suspense } from "react";
import { OnboardingView } from "@/features/onboarding/OnboardingView";
import { listIndustries } from "@/services/repository";
import { PageLoading } from "@/components/layout/PageLoading";
import { ScreenView } from "@/components/analytics/Analytics";

export const metadata: Metadata = { title: "관심 설정" };

export default function OnboardingPage() {
  return (
    <>
      <ScreenView type="onboarding" />
      <Suspense fallback={<PageLoading />}>
        <Content />
      </Suspense>
    </>
  );
}

async function Content() {
  return <OnboardingView industries={await listIndustries()} />;
}
