import "server-only";
import { cacheLife, io } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import fallback from "@/data/fallback/ai.json";
import type {
  Article,
  Claim,
  ClaimLabel,
  DatePrecision,
  EventStatus,
  Highlight,
  Industry,
  IssueEvent,
  RelatedGroup,
  TimelineStep,
} from "@/types/domain";

/** 앱이 쓰는 데이터 전체. 사건·기사 수가 작아 한 번에 읽고 메모리에서 계산한다. */
export interface Dataset {
  /** mock = 저장소 안의 대체 데이터 (같은 AI 기사) */
  source: "supabase" | "mock";
  industries: Industry[];
  articles: Article[];
  events: IssueEvent[];
  highlights: Record<string, Highlight[]>;
  recentNewsIds: Record<string, string[]>;
}

/**
 * Supabase 접속 정보. 서버에서만 읽는다(NEXT_PUBLIC 아님).
 * 값이 없으면 저장소 안의 대체 데이터(src/data/fallback/ai.json)를 쓴다.
 */
function supabaseConfig(): { url: string; key: string } | null {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  return url && key ? { url, key } : null;
}

export async function getDataset(): Promise<Dataset> {
  if (!supabaseConfig()) return mockDataset();
  // 빌드할 때 읽은 데이터를 화면에 굳히지 않는다: 배포 직후나 서버가 다시 켜진 뒤 첫 방문에 예전 산업·기사가 나온다
  await io();
  try {
    return await loadSupabaseCached();
  } catch (error) {
    // 실패는 캐시하지 않는다: 권한·테이블을 고치면 다음 요청부터 바로 Supabase 를 읽는다.
    // 키는 로그에 남기지 않는다. 테이블·네트워크 오류만 알린다.
    console.error("[dataset] Supabase 읽기 실패, 저장소 안의 대체 데이터로 대신합니다:", (error as Error).message);
    return mockDataset();
  }
}

/** 성공한 결과만 몇 분 동안 캐시한다 (실패는 throw 되어 캐시되지 않음) */
async function loadSupabaseCached(): Promise<Dataset> {
  "use cache";
  cacheLife("minutes");
  return supabaseDataset();
}

function mockDataset(): Dataset {
  return { source: "mock", ...(fallback as unknown as Omit<Dataset, "source">) };
}

// ───────────────────────── Supabase ─────────────────────────

type Row = Record<string, unknown>;

const PAGE = 1000;

async function supabaseDataset(): Promise<Dataset> {
  const cfg = supabaseConfig()!;
  const db = createClient(cfg.url, cfg.key, {
    auth: { persistSession: false },
    // 응답이 .next/cache 에 남아 다음 배포에서 다시 쓰이지 않게 한다. 캐시는 loadSupabaseCached 하나만 쓴다
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });

  /** PostgREST 기본 한도(1000행)를 넘는 테이블도 끝까지 읽는다 */
  async function all(table: string, order: string): Promise<Row[]> {
    const rows: Row[] = [];
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await db.from(table).select("*").order(order).range(from, from + PAGE - 1);
      if (error) throw new Error(`${table}: ${error.message}`);
      rows.push(...(data as Row[]));
      if (!data || data.length < PAGE) return rows;
    }
  }

  const [industries, articles, events, links, claims, steps, groups, highlights, recent] = await Promise.all([
    all("industries", "sort"),
    all("articles", "id"),
    all("events", "id"),
    all("event_articles", "position"),
    all("claims", "position"),
    all("timeline_steps", "position"),
    all("related_groups", "position"),
    all("highlights", "position"),
    all("recent_news", "position"),
  ]);

  const s = (v: unknown) => (v == null ? null : String(v));
  const byEvent = (rows: Row[], id: unknown) => rows.filter((r) => r.event_id === id);

  return {
    source: "supabase",
    industries: industries.map((r) => ({ id: String(r.id), name: String(r.name), hasFlow: Boolean(r.has_flow) })),
    articles: articles.map(
      (r): Article => ({
        id: String(r.id),
        industryId: String(r.industry_id),
        title: String(r.title),
        publisher: String(r.publisher),
        publishedAt: String(r.published_at),
        dateFromArticleKey: r.date_from_article_key === true,
        url: s(r.url),
        label: (s(r.label) as ClaimLabel | null) ?? null,
        fact: s(r.fact),
        context: s(r.context),
        impact: s(r.impact),
        aiSummary: Boolean(r.ai_summary),
        // 컬럼이 아직 없는 DB 에서도 동작하도록 없으면 false
        offTopic: Boolean(r.off_topic),
      }),
    ),
    events: events.map(
      (r): IssueEvent => ({
        id: String(r.id),
        industryId: String(r.industry_id),
        title: String(r.title),
        description: String(r.description ?? ""),
        occurredAt: String(r.occurred_at),
        datePrecision: String(r.date_precision) as DatePrecision,
        reportedAt: String(r.reported_at),
        displayOrder: Number(r.display_order),
        basisDate: String(r.basis_date),
        status: String(r.status) as EventStatus,
        correctionNote: s(r.correction_note),
        outlook: String(r.outlook ?? ""),
        monthSummary: s(r.month_summary),
        monthStatus: s(r.month_status),
        articles: byEvent(links, r.id).map((l) => ({
          articleId: String(l.article_id),
          isDirect: Boolean(l.is_direct),
          relevanceNote: s(l.relevance_note),
        })),
        claims: byEvent(claims, r.id).map(
          (c): Claim => ({
            section: String(c.section) as Claim["section"],
            text: String(c.text),
            label: String(c.label) as ClaimLabel,
            sourceArticleIds: (c.source_article_ids as string[]) ?? [],
            aiSummary: Boolean(c.ai_summary),
            reviewed: c.reviewed === true,
          }),
        ),
        timeline: byEvent(steps, r.id).map(
          (t): TimelineStep => ({
            kind: String(t.kind) as TimelineStep["kind"],
            period: String(t.period),
            text: String(t.text),
            articleIds: (t.article_ids as string[]) ?? [],
          }),
        ),
        relatedGroups: byEvent(groups, r.id).map(
          (g): RelatedGroup => ({
            title: String(g.title),
            description: String(g.description ?? ""),
            articleIds: (g.article_ids as string[]) ?? [],
          }),
        ),
      }),
    ),
    highlights: highlights.reduce<Record<string, Highlight[]>>((acc, h) => {
      const key = String(h.industry_id);
      (acc[key] ??= []).push({
        eventId: String(h.event_id),
        date: String(h.date_label),
        title: String(h.title),
        summary: String(h.summary),
        aiSummary: Boolean(h.ai_summary),
        groupId: s(h.group_id),
      });
      return acc;
    }, {}),
    recentNewsIds: recent.reduce<Record<string, string[]>>((acc, r) => {
      (acc[String(r.industry_id)] ??= []).push(String(r.article_id));
      return acc;
    }, {}),
  };
}
