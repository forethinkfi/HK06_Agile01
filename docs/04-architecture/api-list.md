# MVP API 목록

트렌디그(TRANDIG) MVP가 쓰는 API를 정리한 문서입니다. 기준: `feature/mvp-trandig` 브랜치, 2026-12-18.

- 배포 주소: https://hk06-agile01-n.onrender.com
- 키 값은 이 문서에 적지 않습니다. 변수 이름만 적습니다.

## 한눈에 보기

| 구분 | API | 어디서 부르나 | 필요한 환경 변수 |
|---|---|---|---|
| 우리 앱 API | `/api/*` 9개 (아래 표) | 브라우저·외부 확인용 | 없음 |
| 데이터베이스 | Supabase (PostgREST, `@supabase/supabase-js`) | 앱 서버(읽기), 팀원 PC 스크립트(쓰기) | `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`(스크립트만) |
| AI 요약 | Google Gemini API `generateContent` | 팀원 PC 스크립트(미리 만들기), 앱 서버(예비) | `GEMINI_API_KEY`, `GEMINI_MODEL`(선택), `GEMINI_API_BASE`(선택) |
| 글꼴 | jsDelivr CDN (Pretendard) | 브라우저 | 없음 |
| 이용 통계 | Google 태그 관리자·GA4 (`ga4-gtm-tracking-plan.md`) | 브라우저 | `GTM_ID`(없으면 꺼짐) |

실제 연동이 **없는** 것:

- **로그인:** 카카오·Google·이메일 버튼은 목업입니다. 외부 인증 API를 부르지 않고, 로그인 상태는 브라우저 sessionStorage 에만 둡니다 (`src/store/session.ts`).
- **관심 산업·보관함:** 서버 API 없이 브라우저 localStorage 에 저장합니다.

## 1. 우리 앱 API (Next.js Route Handler)

- 위치: `src/app/api/**/route.ts`
- 모두 `GET`, 인증 없음, JSON 응답
- 데이터는 `src/services/repository.ts` 를 거쳐 Supabase 에서 읽습니다. 키가 없거나 읽기에 실패하면 저장소 안의 대체 데이터(`src/data/fallback/ai.json`, 같은 AI 기사)를 씁니다.

| 메서드·경로 | 하는 일 | 쿼리 | 쓰는 화면 |
|---|---|---|---|
| `GET /api/health` | 배포 확인. 데이터 출처(`supabase`/`mock`)와 AI 키 설정 여부(`configured`/`missing`)만 알려줌. 키 값은 내보내지 않음 | – | 배포 점검 |
| `GET /api/industries` | 산업 목록 (`id`, `name`) | – | 관심 설정 |
| `GET /api/industries/{id}/highlights` | 산업의 주요 흐름 (기간 2026-01..2026-12) | – | 홈 |
| `GET /api/industries/{id}/timeline` | 월별 주요 사건 | `from`, `to` (YYYY-MM) | 월별 주요 사건 |
| `GET /api/events/{id}` | 사건 상세: 설명, 날짜, 상태, AI 요약 문장(`claims`), 전체 흐름, 전망, 근거 기사 수 | – | 사건 상세 |
| `GET /api/events/{id}/articles` | 사건의 근거 기사 목록 (번호, 직접/관련 구분, 관련 이유) | `month=1` 이면 사건이 속한 달 기사만 | 사건 상세 · 그달 기사·근거 |
| `GET /api/events/{id}/related` | 관련 뉴스 흐름 (묶음별 기사) | – | 관련 뉴스 흐름 |
| `GET /api/articles/{id}` | 기사 상세 + 연결된 사건 id 목록 | – | 기사 상세 |
| `GET /api/search` | 키워드 기사 검색 | 아래 참고 | 홈 검색 (`HomeSearch.tsx` 가 직접 호출) |

`/api/search` 쿼리:

| 이름 | 설명 |
|---|---|
| `q` | 검색어, 50자까지 |
| `scope` | `all` 이면 전체 산업, 없으면 산업 하나 |
| `industryId` | 산업 id, 기본값 `ai` |
| `year` | 연도 (2026) |
| `m` | 달, 쉼표로 여러 개 (01–12). 없으면 고른 해 전체 |
| `from`, `to` | YYYY-MM 범위 (year 대신 쓸 수 있음) |

오류 응답:

| 상태 코드 | 본문 |
|---|---|
| 400 | `{ "error": "bad_request", "message": "..." }` (예: 날짜 형식이 틀림) |
| 404 | `{ "error": "not_found", "message": "...을(를) 찾을 수 없어요." }` |

참고: 화면 대부분은 이 API를 거치지 않고, 서버 컴포넌트가 `repository.ts` 를 직접 부릅니다. 브라우저에서 직접 부르는 것은 검색뿐입니다.

## 2. Supabase

- 라이브러리: `@supabase/supabase-js`
- 읽는 테이블 (`src/services/dataset.ts`): `industries`, `articles`, `events`, `event_articles`, `claims`, `timeline_steps`, `related_groups`, `highlights`, `recent_news`
- 1,000행씩 나눠서 끝까지 읽습니다 (PostgREST 기본 한도).

| 누가 | 키 | 권한 |
|---|---|---|
| 앱 서버 (Render) | `SUPABASE_ANON_KEY` | RLS 로 읽기만 |
| `npm run seed` (`scripts/seed-supabase.ts`) | `SUPABASE_SERVICE_ROLE_KEY` | 데이터 넣기 (upsert·delete·insert). 팀원 PC 에서만, Render 에 넣지 않음 |
| `npm run ai:precompute` (`scripts/ai-precompute.ts`) | 읽기는 anon, 저장은 service role | `claims` 테이블에 AI 요약 저장 |

기사 원문(본문)은 Supabase 와 Git 어디에도 올리지 않습니다. 기사 제목·요약·링크만 저장합니다.

## 3. Google Gemini API

- 호출 코드: `src/lib/gemini.ts`
- 엔드포인트 (기본 주소 `https://generativelanguage.googleapis.com`):

| 메서드·경로 | 용도 |
|---|---|
| `POST /v1beta/models/{model}:generateContent` | 사건 AI 요약 생성. JSON 스키마로 응답, temperature 0.2 |
| `GET /v1beta/models?pageSize=200` | 지정한 모델이 없을 때 쓸 수 있는 flash 모델 찾기 |

- 인증: `x-goog-api-key` 헤더 (서버에서만. `NEXT_PUBLIC_` 를 붙이지 않음)
- 기본 모델: `gemini-2.5-flash` (`GEMINI_MODEL` 로 바꿀 수 있음)
- 503·429 응답이면 2초 뒤 한 번 다시 시도합니다.
- 입력: 사건 제목과 근거 기사의 제목·요약(사실·맥락·영향)만 보냅니다. 기사 본문은 보내지 않습니다.

어디서 부르나:

1. **평소:** `npm run ai:precompute` 로 팀원 PC 에서 미리 만들어 Supabase `claims` 에 저장합니다. 앱은 저장된 요약을 보여줍니다.
2. **예비:** 저장된 요약이 없는 사건만 앱 서버가 직접 부릅니다 (`src/services/aiSummary.ts`). 결과는 사건마다 하루 동안 재사용하고, 실패하면 요약 없이 보여줍니다.

## 4. 그 밖의 외부 리소스

| 리소스 | 주소 | 용도 |
|---|---|---|
| Pretendard 글꼴 | `cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9` | 본문 글꼴. 못 불러오면 시스템 글꼴 |
| 한국경제(한경닷컴) 기사 링크 | `www.hankyung.com/article/...` | 기사 상세의 "원문 보기" 링크. 앱이 API로 부르지 않음 |

## 환경 변수 요약

| 변수 | Render | 팀원 PC 스크립트 |
|---|---|---|
| `SUPABASE_URL` | 넣음 | 넣음 |
| `SUPABASE_ANON_KEY` | 넣음 | 넣음 |
| `GEMINI_API_KEY` | 넣음 | 넣음 |
| `GEMINI_MODEL` | 선택 | 선택 |
| `SUPABASE_SERVICE_ROLE_KEY` | **넣지 않음** | 넣음 |

키는 `.env.local`(Git 에서 제외)과 Render Environment 에만 둡니다. `.env.example` 에는 이름만 적습니다.
