/**
 * TRANDIG 도메인 타입.
 * 필드 이름은 API 검토 문서(API.pdf)의 "내부 API 명세 초안"을 따른다.
 * 명세에 없는 필드는 `// 확장` 으로 표시한다.
 */

export type IndustryId = string;

export interface Industry {
  id: IndustryId;
  name: string;
  /** 월별 흐름 데이터가 있는 산업인지 (MVP는 반도체만) */ // 확장
  hasFlow: boolean;
}

/** 근거(확인된 사실)·분석·전망 라벨 (PRD 8장). 화면 표시는 "근거" */
export type ClaimLabel = "fact" | "analysis" | "forecast";

export const LABEL_TEXT: Record<ClaimLabel, string> = {
  fact: "근거",
  analysis: "분석",
  forecast: "전망",
};

/** 발생일 정밀도. 발생일을 모르면 "unknown" 으로 두고 보도일(reportedAt)을 쓴다. */
export type DatePrecision = "day" | "month" | "unknown";

export type EventStatus = "published" | "withdrawn" | "corrected";

export interface Article {
  id: string;
  industryId: IndustryId;
  title: string;
  publisher: string;
  /** YYYY-MM-DD */
  publishedAt: string;
  dateFromArticleKey?: boolean;
  /** 원문 주소. 기사 데이터와 매핑하지 못하면 null ("원문 링크 준비 중") */
  url: string | null;
  /** 사실·분석·전망 라벨. 분류 전이면 null */
  label: ClaimLabel | null;
  /** 기사 상세의 사실·맥락·영향 요약 */ // 확장
  fact: string | null;
  context: string | null;
  impact: string | null;
  /** 요약을 AI가 썼는지 */
  aiSummary: boolean;
  /** 반도체와 무관한 기사. 키워드 검색 결과에서 뺀다 (사건 화면·기사 화면에는 영향 없음) */
  offTopic?: boolean;
}

export type ClaimSection = "change" | "background" | "outlook";

export const SECTION_TEXT: Record<ClaimSection, string> = {
  change: "핵심 변화",
  background: "변화 배경",
  outlook: "향후 전망",
};

export interface Claim {
  section: ClaimSection;
  text: string;
  label: ClaimLabel;
  /** 근거 기사 id. 화면에는 사건 기사 목록에서의 번호로 보여준다 */
  sourceArticleIds: string[];
  aiSummary: boolean;
  /** 팀이 확인했는지. AI 가 썼고 확인 전이면 화면에 '검토 전' */
  reviewed?: boolean;
}

export type TimelineStepKind = "start" | "selected" | "change" | "now";

export const STEP_TEXT: Record<TimelineStepKind, string> = {
  start: "시작",
  selected: "선택한 사건",
  change: "주요 변화",
  now: "현재",
};

export interface TimelineStep {
  kind: TimelineStepKind;
  /** YYYY-MM */
  period: string;
  text: string;
  articleIds: string[];
}

/** 사건과 기사의 연결 (event_articles) */
export interface EventArticleLink {
  articleId: string;
  /** 사건의 직접 근거인지 */
  isDirect: boolean;
  /** 사건과의 관련성 한 줄 */
  relevanceNote: string | null;
}

export interface RelatedGroup {
  title: string;
  description: string;
  articleIds: string[];
}

export interface IssueEvent {
  id: string;
  industryId: IndustryId;
  title: string;
  /** 한 줄 설명 */
  description: string;
  /** YYYY-MM-DD (datePrecision 이 month 면 그 달 1일) */
  occurredAt: string;
  datePrecision: DatePrecision;
  /** 대표 보도일 YYYY-MM-DD */
  reportedAt: string;
  /** 같은 달 안의 순서. 영향력 조건을 많이 충족한 순 */
  displayOrder: number;
  /** 사건 요약 기준일 YYYY-MM-DD */ // 확장
  basisDate: string;
  status: EventStatus;
  correctionNote: string | null;
  /** 근거 기사. 순서가 곧 근거 번호 [1], [2] ... */
  articles: EventArticleLink[];
  claims: Claim[];
  timeline: TimelineStep[];
  /** 타임라인 끝의 전망 한 줄 */
  outlook: string;
  /** "n월 기사만 보기" 탭의 요약 */ // 확장
  monthSummary: string | null;
  monthStatus: string | null;
  relatedGroups: RelatedGroup[];
}

export interface Highlight {
  eventId: string;
  /** YY.MM */
  date: string;
  title: string;
  summary: string;
  aiSummary: boolean;
  groupId: string | null;
}

/** 월별 흐름 응답 (GET /api/industries/{id}/timeline) */
export interface TimelineEventItem {
  id: string;
  title: string;
  occurredAt: string;
  datePrecision: DatePrecision;
  reportedAt: string;
  displayOrder: number;
  articleCount: number;
  /** 사건이 속한 연관 흐름 제목. 같은 달에 같은 흐름의 사건이 여럿이면 월별 화면에서 한 카드로 묶는다 */
  flowTitle: string | null;
  /** 연관 흐름 전체의 기사 수 */
  flowArticleCount: number;
}

/** 월별 화면의 한 줄: 사건 하나, 또는 같은 흐름의 사건 묶음 */
export type TimelineEntry =
  | { kind: "event"; event: TimelineEventItem }
  | { kind: "flow"; title: string; events: TimelineEventItem[]; articleCount: number };

export interface TimelineMonth {
  /** YYYY-MM */
  month: string;
  /** 기본으로 보여줄 사건 (최대 3개) */
  events: TimelineEventItem[];
  /** 더 보기로 펼칠 사건 */
  moreEvents: TimelineEventItem[]; // 확장
  hasMore: boolean;
}
