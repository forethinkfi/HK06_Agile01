import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/layout/PageLoading";
import { ScreenView } from "@/components/analytics/Analytics";
import { LibraryOrganizeView } from "@/features/library/LibraryOrganizeView";

export const metadata: Metadata = { title: "폴더·메모 정리" };

/** 21-A 선택 정리: 스크랩 완료 시트의 '보관함으로 가서 정하기'에서 온다. 주소: /library/{스크랩 id}/organize */
export default function LibraryOrganizePage({ params }: PageProps<"/library/[id]/organize">) {
  return (
    <>
      <ScreenView type="library" />
      <Suspense fallback={<PageLoading />}>
        <Content params={params} />
      </Suspense>
    </>
  );
}

async function Content({ params }: Pick<PageProps<"/library/[id]/organize">, "params">) {
  const { id } = await params;
  return <LibraryOrganizeView id={id} />;
}
