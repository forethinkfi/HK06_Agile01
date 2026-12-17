/**
 * Figma 목업 데이터를 Supabase 에 넣는다 (같은 id 는 덮어쓴다).
 *
 * 준비: supabase/schema.sql 을 Supabase SQL Editor 에서 먼저 실행한다.
 * 실행: npm run seed   (.env.local 의 SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY 를 쓴다)
 *
 * 서비스 키는 RLS 를 건너뛰므로 이 스크립트에서만 쓰고, 앱·Render 에는 넣지 않는다.
 * 키 값은 화면에 출력하지 않는다.
 */
import { createClient } from "@supabase/supabase-js";
import { articles, events, highlights, industries, recentNewsIds } from "../src/data/mock/index.ts";

const url = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error("SUPABASE_URL 과 SUPABASE_SERVICE_ROLE_KEY 가 .env.local 에 있어야 해요.");
  process.exit(1);
}

const db = createClient(url, serviceKey, { auth: { persistSession: false } });

async function upsert(table: string, rows: object[], onConflict: string) {
  if (rows.length === 0) return;
  const { error } = await db.from(table).upsert(rows, { onConflict });
  if (error) throw new Error(`${table}: ${error.message}`);
  console.log(`  ${table}: ${rows.length}행`);
}

/** 사건에 딸린 행(요약·타임라인·묶음·하이라이트)은 지우고 다시 넣는다 */
async function replaceChildren(table: string, rows: object[]) {
  const ids = events.map((e) => e.id);
  const { error } = await db.from(table).delete().in("event_id", ids);
  if (error) throw new Error(`${table} 지우기: ${error.message}`);
  if (rows.length === 0) return;
  const { error: insertError } = await db.from(table).insert(rows);
  if (insertError) throw new Error(`${table}: ${insertError.message}`);
  console.log(`  ${table}: ${rows.length}행`);
}

async function main() {
  console.log("Supabase 에 목업 데이터를 넣어요");
  await upsert(
    "industries",
    industries.map((i, sort) => ({ id: i.id, name: i.name, has_flow: i.hasFlow, sort })),
    "id",
  );
  await upsert(
    "articles",
    articles.map((a) => ({
      id: a.id,
      industry_id: a.industryId,
      title: a.title,
      publisher: a.publisher,
      published_at: a.publishedAt,
      url: a.url,
      label: a.label,
      fact: a.fact,
      context: a.context,
      impact: a.impact,
      ai_summary: a.aiSummary,
    })),
    "id",
  );
  await upsert(
    "events",
    events.map((e) => ({
      id: e.id,
      industry_id: e.industryId,
      title: e.title,
      description: e.description,
      occurred_at: e.occurredAt,
      date_precision: e.datePrecision,
      reported_at: e.reportedAt,
      display_order: e.displayOrder,
      basis_date: e.basisDate,
      status: e.status,
      correction_note: e.correctionNote,
      outlook: e.outlook,
      month_summary: e.monthSummary,
      month_status: e.monthStatus,
    })),
    "id",
  );
  await replaceChildren(
    "event_articles",
    events.flatMap((e) =>
      e.articles.map((l, i) => ({
        event_id: e.id,
        article_id: l.articleId,
        position: i + 1,
        is_direct: l.isDirect,
        relevance_note: l.relevanceNote,
      })),
    ),
  );
  await replaceChildren(
    "claims",
    events.flatMap((e) =>
      e.claims.map((c, position) => ({
        event_id: e.id,
        position,
        section: c.section,
        text: c.text,
        label: c.label,
        source_article_ids: c.sourceArticleIds,
        ai_summary: c.aiSummary,
        reviewed: c.reviewed ?? false,
      })),
    ),
  );
  await replaceChildren(
    "timeline_steps",
    events.flatMap((e) =>
      e.timeline.map((s, position) => ({
        event_id: e.id,
        position,
        kind: s.kind,
        period: s.period,
        text: s.text,
        article_ids: s.articleIds,
      })),
    ),
  );
  await replaceChildren(
    "related_groups",
    events.flatMap((e) =>
      e.relatedGroups.map((g, position) => ({
        event_id: e.id,
        position,
        title: g.title,
        description: g.description,
        article_ids: g.articleIds,
      })),
    ),
  );
  await replaceChildren(
    "highlights",
    highlights.map((h, position) => ({
      industry_id: "semiconductor",
      event_id: h.eventId,
      position,
      date_label: h.date,
      title: h.title,
      summary: h.summary,
      ai_summary: h.aiSummary,
      group_id: h.groupId,
    })),
  );
  await upsert(
    "recent_news",
    Object.entries(recentNewsIds).flatMap(([industryId, ids]) =>
      ids.map((articleId, position) => ({ industry_id: industryId, article_id: articleId, position })),
    ),
    "industry_id,article_id",
  );
  console.log("끝났어요.");
}

main().catch((error: Error) => {
  console.error("실패:", error.message);
  process.exit(1);
});
