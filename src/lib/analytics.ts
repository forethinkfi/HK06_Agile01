/**
 * GA4·GTM 측정 (TRANDIG-GA4-GTM-설치계획서 기준).
 * 앱은 window.dataLayer 에 이벤트만 넣는다. GTM 이 없으면(GTM_ID 미설정) 아무 데도 전송되지 않는다.
 *
 * - 값 초기화: 이벤트마다 아래 파라미터 전부를 넣고, 해당 없는 값은 undefined 로 지운다
 *   (GTM 데이터 영역이 앞 이벤트의 값을 이어 쓰는 것을 막는다).
 * - 출발 위치: 링크를 누를 때 일회성 선택 기록을 남기고, 그 대상 화면이 실제로 표시될 때 소모해 한 번만 보낸다.
 *   직접 주소 입력·새로고침·뒤로/앞으로 가기에는 기록이 없으므로 선택 이벤트를 보내지 않는다.
 * - 검색어·메모·기사 제목·본문은 보내지 않는다.
 */

export type ScreenType =
  | "login"
  | "onboarding"
  | "home"
  | "timeline"
  | "event"
  | "related_flow"
  | "article"
  | "articles"
  | "search"
  | "library"
  | "my"
  | "missed"
  | "briefing"
  | "month_articles";

export type EventOrigin = "monthly_list" | "highlights" | "related_flow" | "article_detail";
export type ArticleOrigin = "monthly_list" | "month_tab" | "timeline_step" | "sources" | "related_flow";

type Params = {
  screen_type?: ScreenType;
  industry_id?: string;
  flow_year?: string;
  news_event_id?: string;
  event_month?: string;
  origin?: EventOrigin | ArticleOrigin;
  list_position?: number;
  hidden_individual_count?: number;
  hidden_count?: number;
  evidence_count?: number;
  article_id?: string;
};

const PARAM_KEYS: (keyof Params)[] = [
  "screen_type",
  "industry_id",
  "flow_year",
  "news_event_id",
  "event_month",
  "origin",
  "list_position",
  "hidden_individual_count",
  "hidden_count",
  "evidence_count",
  "article_id",
];

type EventName = "page_view" | "flow_event_open" | "month_events_expand" | "evidence_article_open";

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
  }
}

export function track(event: EventName, params: Params) {
  if (typeof window === "undefined") return;
  const payload: Record<string, unknown> = { event };
  for (const k of PARAM_KEYS) payload[k] = params[k]; // 없는 값은 undefined 로 지운다
  (window.dataLayer ??= []).push(payload);
}

/** 타임라인에서 연도를 하나만 골랐을 때만 그 연도, 아니면 all */
export function flowYearOf(years: string[] | undefined | null): string {
  return years && years.length === 1 ? years[0] : "all";
}

// ───────────── 화면 조회 ─────────────

let lastScreenPath: string | null = null;

/**
 * 화면이 실제로 표시될 때 1회. 같은 경로에서 쿼리만 바뀌거나(기간·탭) 다시 그려질 때는 보내지 않는다.
 * 새로고침은 모듈이 새로 올라오므로 다시 보낸다.
 */
export function trackScreen(params: Params & { screen_type: ScreenType }) {
  if (typeof window === "undefined") return;
  const path = window.location.pathname;
  if (path === lastScreenPath) return;
  lastScreenPath = path;
  track("page_view", params);
}

// ───────────── 일회성 선택 기록 ─────────────

export type Selection =
  | { kind: "event"; id: string; origin: EventOrigin; listPosition?: number; flowYear?: string }
  | { kind: "article"; id: string; origin: ArticleOrigin; eventId: string };

type StoredSelection = Selection & { path: string; at: number };

const KEY = "trandig.ga.selection";
const MAX_AGE_MS = 60_000;

function targetPath(s: Selection) {
  return s.kind === "event" ? `/events/${s.id}` : `/articles/${s.id}`;
}

function read(): StoredSelection | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as StoredSelection) : null;
  } catch {
    return null;
  }
}

function clear() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // 저장소를 못 쓰면 기록도 없다
  }
}

/** 링크를 누를 때. 새 선택은 이전 기록을 대체한다 */
export function recordSelection(s: Selection) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ ...s, path: targetPath(s), at: Date.now() }));
  } catch {
    // 저장소를 못 쓰면 측정만 빠진다
  }
}

/** 화면 경로가 바뀔 때마다: 기록의 대상이 아닌 화면에 도착했으면(취소·다른 대상) 기록을 버린다 */
export function discardStaleSelection(pathname: string) {
  const s = read();
  if (s && (s.path !== pathname || Date.now() - s.at > MAX_AGE_MS)) clear();
}

/** 대상 화면이 표시될 때: 유형·ID 가 일치하면 기록을 소모해 돌려주고, 아니면 버린다 */
export function consumeSelection<K extends Selection["kind"]>(kind: K, id: string): Extract<Selection, { kind: K }> | null {
  const s = read();
  if (!s) return null;
  clear();
  if (s.kind !== kind || s.id !== id || Date.now() - s.at > MAX_AGE_MS) return null;
  return s as unknown as Extract<Selection, { kind: K }>;
}
