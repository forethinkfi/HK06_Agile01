import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import Script from "next/script";
import "./globals.css";
import { LoginPromptHost } from "@/components/ui/LoginPrompt";
import { StorageWarning } from "@/components/layout/AppShellClient";
import { SelectionGuard } from "@/components/analytics/Analytics";
import { gtmId } from "@/lib/gtm";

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
  const gtm = gtmId();
  return (
    <html lang="ko">
      <head>
        {/* 본문 글꼴 Pretendard. 불러오지 못하면 시스템 글꼴을 쓴다 */}
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
        {/* GA4·GTM (TRANDIG-GA4-GTM-설치계획서). GTM_ID 가 없으면 싣지 않는다 */}
        {gtm && (
          <Script id="gtm" strategy="afterInteractive">
            {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtm}');`}
          </Script>
        )}
      </head>
      <body>
        {gtm && (
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${gtm}`}
              height="0"
              width="0"
              style={{ display: "none", visibility: "hidden" }}
              title="Google Tag Manager"
            />
          </noscript>
        )}
        {/* 기준 화면 390×844. PC 에서는 가운데 390px 모바일 화면으로 보인다 */}
        <div className="mx-auto flex min-h-dvh w-full max-w-[393px] flex-col bg-paper">{children}</div>
        <LoginPromptHost />
        <StorageWarning />
        <Suspense fallback={null}>
          <SelectionGuard />
        </Suspense>
      </body>
    </html>
  );
}
