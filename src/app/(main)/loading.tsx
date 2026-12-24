import { PageLoading } from "@/components/layout/PageLoading";

/** 다른 화면으로 넘어갈 때 서버 응답을 기다리는 동안 바로 보이는 로딩 (하단 탭 바는 그대로 남는다) */
export default function Loading() {
  return <PageLoading />;
}
