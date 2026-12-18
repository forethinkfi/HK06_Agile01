-- TRANDIG MVP 테이블. Supabase 대시보드 → SQL Editor 에 붙여 넣고 한 번 실행한다.
-- 다시 실행해도 되도록 if not exists / drop policy if exists 를 쓴다.
-- 필드 이름은 API 검토 문서의 데이터 구조를 snake_case 로 옮긴 것이다.

create table if not exists industries (
  id text primary key,
  name text not null,
  has_flow boolean not null default false,
  sort int not null default 0
);

create table if not exists articles (
  id text primary key,
  industry_id text not null references industries(id),
  title text not null,
  publisher text not null,
  published_at date not null,
  date_from_article_key boolean not null default false,
  url text,                                   -- 원문 주소. 매핑 못 하면 null
  label text check (label in ('fact', 'analysis', 'forecast')),
  fact text,                                  -- 사실·맥락·영향 요약 (본문은 저장하지 않는다)
  context text,
  impact text,
  ai_summary boolean not null default false,
  off_topic boolean not null default false     -- 반도체와 무관한 기사. 키워드 검색에서 뺀다
);
alter table articles add column if not exists off_topic boolean not null default false;
create index if not exists articles_industry_idx on articles (industry_id, published_at desc);

create table if not exists events (
  id text primary key,
  industry_id text not null references industries(id),
  title text not null,
  description text not null default '',
  occurred_at date not null,
  date_precision text not null check (date_precision in ('day', 'month', 'unknown')),
  reported_at date not null,
  display_order int not null default 1,       -- 같은 달 안의 순서 (영향력 조건을 많이 충족한 순)
  basis_date date not null,                   -- 사건 요약 기준일
  status text not null default 'published' check (status in ('published', 'withdrawn', 'corrected')),
  correction_note text,
  outlook text not null default '',           -- 타임라인 끝의 전망 한 줄
  month_summary text,
  month_status text
);

create table if not exists event_articles (
  event_id text not null references events(id) on delete cascade,
  article_id text not null references articles(id),
  position int not null,                      -- 근거 번호 [1], [2] ...
  is_direct boolean not null default false,
  relevance_note text,
  primary key (event_id, article_id)
);

create table if not exists claims (
  id bigint generated always as identity primary key,
  event_id text not null references events(id) on delete cascade,
  position int not null,
  section text not null check (section in ('change', 'background', 'outlook')),
  text text not null,
  label text not null check (label in ('fact', 'analysis', 'forecast')),
  source_article_ids text[] not null default '{}',
  ai_summary boolean not null default true,
  reviewed boolean not null default false     -- 팀이 확인했는지 (AI 문장은 확인 전이면 '검토 전' 표시)
);
alter table claims add column if not exists reviewed boolean not null default false;

create table if not exists timeline_steps (
  id bigint generated always as identity primary key,
  event_id text not null references events(id) on delete cascade,
  position int not null,
  kind text not null check (kind in ('start', 'selected', 'change', 'now')),
  period text not null,                       -- YYYY-MM
  text text not null,
  article_ids text[] not null default '{}'
);

create table if not exists related_groups (
  id bigint generated always as identity primary key,
  event_id text not null references events(id) on delete cascade,
  position int not null,
  title text not null,
  description text not null default '',
  article_ids text[] not null default '{}'
);

create table if not exists highlights (
  id bigint generated always as identity primary key,
  industry_id text not null references industries(id),
  event_id text not null references events(id) on delete cascade,
  position int not null,
  date_label text not null,                   -- YY.MM
  title text not null,
  summary text not null,
  ai_summary boolean not null default true,
  group_id text
);

create table if not exists recent_news (
  industry_id text not null references industries(id),
  article_id text not null references articles(id),
  position int not null,
  primary key (industry_id, article_id)
);

-- ── RLS: 공개 키(anon / publishable)로는 읽기만 된다. 쓰기는 서비스 키를 가진 스크립트만 ──
do $$
declare t text;
begin
  foreach t in array array[
    'industries', 'articles', 'events', 'event_articles', 'claims',
    'timeline_steps', 'related_groups', 'highlights', 'recent_news'
  ] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists "public read" on %I', t);
    execute format('create policy "public read" on %I for select to anon, authenticated using (true)', t);
  end loop;
end $$;

-- ── 읽기 권한(GRANT): 최근 Supabase 는 새 테이블에 anon 권한을 자동으로 주지 않는다 ──
-- 권한이 없으면 "permission denied for table ..." 오류가 난다. 쓰기 권한은 주지 않는다.
grant usage on schema public to anon, authenticated;
grant select on
  industries, articles, events, event_articles, claims,
  timeline_steps, related_groups, highlights, recent_news
to anon, authenticated;
