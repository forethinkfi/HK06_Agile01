import type { Metadata, Viewport } from "next";
import "./globals.css";
import { LoginPromptHost } from "@/components/ui/LoginPrompt";
import { StorageWarning } from "@/components/layout/AppShellClient";

export const metadata: Metadata = {
  title: { default: "TRANDIG", template: "%s · TRANDIG" },
  description: "산업의 변화를 기사와 함께 살펴보세요. 달마다 중심이 된 사건과 근거 기사를 흐름으로 보여줘요.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f5f5f3",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko">
      <head>
        {/* 본문 글꼴 Pretendard. 불러오지 못하면 시스템 글꼴을 쓴다 */}
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body>
        {/* 기준 화면 390×844. PC 에서는 가운데 390px 모바일 화면으로 보인다 */}
        <div className="mx-auto flex min-h-dvh w-full max-w-[390px] flex-col bg-paper">{children}</div>
        <LoginPromptHost />
        <StorageWarning />
      </body>
    </html>
  );
}
