import { Suspense } from "react";
import { BottomTabBar } from "@/components/layout/BottomTabBar";

/** 앱 본 화면 공통: 아래에 하단 탭 바 (온보딩에서는 숨긴다). 주소를 읽으므로 Suspense 안에 둔다 */
export default function MainLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      {children}
      <Suspense fallback={null}>
        <BottomTabBar />
      </Suspense>
    </>
  );
}
