import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /*
   * 와이어프레임 v2: 첫 화면은 01 전체 기사, 예전 홈(/home)은 '산업 흐름' 탭의 관심 산업 홈(/timeline).
   * 페이지 안 redirect() 는 Cache Components 프리렌더 검사에 걸려 설정에서 보낸다.
   */
  async redirects() {
    return [
      { source: "/", destination: "/articles", permanent: false },
      { source: "/home", destination: "/timeline", permanent: false },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
