import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import Script from "next/script";
import "./globals.css";
import { Splash } from "@/components/Splash";
import { FlowLoginHost } from "@/components/ui/FlowLogin";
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
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f5f3" },
    { media: "(prefers-color-scheme: dark)", color: "#1a1c1e" },
  ],
  // 다크 색을 직접 준다고 알려, 브라우저가 색을 억지로 뒤집지 않게 한다 (globals.css 맨 아래)
  colorScheme: "light dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const gtm = gtmId();
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        {/* 글꼴 Noto Sans KR (와이어프레임 v2). 불러오지 못하면 시스템 글꼴을 쓴다 */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* 앱 라우터의 루트 레이아웃이라 모든 화면에 실린다 (pages/_document 규칙은 해당 없음) */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700&display=swap"
        />
        {/*
          GA4·GTM (TRANDIG-GA4-GTM-설치계획서). GTM_ID 가 없으면 싣지 않는다.
          gtag('set', send_page_view=false) 를 GTM 보다 먼저 건다. Google 태그 안의 send_page_view=false 만으로는
          GA4 가 첫 로드에 쿼리 포함 주소로 자동 page_view 를 한 번 더 보낸다 (2026-12-18 실측). 화면 조회는 앱이 직접 보낸다.
        */}
        {gtm && (
          <Script id="gtm" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){window.dataLayer.push(arguments)}gtag('set',{send_page_view:false});(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtm}');`}
          </Script>
        )}
      </head>
      <body>
        <Splash />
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
        {/* 기준 화면 360×870 (와이어프레임). PC 에서는 가운데 393px 모바일 화면으로 보인다 */}
        <div className="mx-auto flex min-h-dvh w-full max-w-[393px] flex-col paper-grain">{children}</div>
        <FlowLoginHost />
        <StorageWarning />
        <Suspense fallback={null}>
          <SelectionGuard />
        </Suspense>
      </body>
    </html>
  );
}
