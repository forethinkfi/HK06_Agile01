import { getDataSource } from "@/services/repository";
import { aiSummaryEnabled } from "@/services/aiSummary";

/**
 * 배포 확인용. 키 값은 절대 내보내지 않고, 연결 여부만 알려준다.
 * - data: "supabase" 면 Supabase 에서 읽는 중, "mock" 이면 키가 없거나 Supabase 읽기에 실패해 목업 사용 중
 * - aiSummary: GEMINI_API_KEY 가 서버에 설정돼 있는지 (실제 호출 성공 여부는 사건 화면의 '검토 전' 표시로 확인)
 */
export async function GET() {
  return Response.json({
    status: "ok",
    data: await getDataSource(),
    aiSummary: aiSummaryEnabled() ? "configured" : "missing",
    timestamp: new Date().toISOString(),
  });
}
