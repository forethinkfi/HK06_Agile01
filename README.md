# trendig — 이슈 흐름 기반 산업 뉴스 서비스

> 관심 산업의 한 해를 **달마다 가장 중심이 된 사건의 흐름**으로 보여주고, 사건을 누르면 근거 기사를 읽게 하는 뉴스 서비스입니다.
> (이전 가제: ‘한경 잇다’)

React · Next.js(App Router, TypeScript, Tailwind CSS) 기반이며, 애자일(스크럼) 산출물을 같은 저장소의 `docs/` 에서 함께 관리합니다.
제품 기준 문서는 [PRD (2026.12.17, 12.18 반영본)](docs/00-vision/prd.md) 입니다. README 내용과 PRD가 다르면 PRD를 따릅니다.

## 제품 한눈에 보기

### 해결하려는 문제

뉴스 기사는 하나씩 흩어져 있어, 내가 보려는 기간에 달마다 무엇이 중심이었는지와 각 변화의 근거를 알려면 여러 기사를 직접 찾아 순서를 맞춰야 합니다.

**목표 — 사용자가 관심 있는 산업의 흐름을 파악하도록 돕는 것**

**제품 가설** — 기간 안의 월별 주요 사건을 한 흐름에 놓고 사건마다 기사를 연결하면, 독자는 산업이 어떻게 바뀌어 왔는지 근거와 함께 스스로 설명할 수 있다. (사용자 조사로 검증 예정)

**차별점** — 한국 기업·정책 중심의 한 해 흐름을, 원문 기사와 사실·전망 구분까지 보여줍니다. AI가 빠뜨리는 국내 사건까지 담은 월별 흐름으로 시작합니다.

### 핵심 사용자

| 항목 | 내용 |
| --- | --- |
| 페르소나 | **조현수** (29세, 가상 인물) — 반도체 기업 취업을 준비하는 공학도 |
| 원하는 것(가정) | 반도체 산업의 최근 변화를 빠르게 파악하고, 면접·지원서에 쓸 근거 기사를 보관함에 모으기 |
| 완료 조건 | 2026년 반도체 산업의 큰 변화를 순서대로 근거와 함께 설명하고, 확정된 사실과 전망을 구별한다 |

자세한 내용: [조현수 페르소나](docs/08-research/persona/mvpver.01%20조현수%20페르소나.md), [AS-IS 인터뷰 정리](docs/00-vision/interviews/as-is-interview-summary.md)

### MVP 범위

MVP는 **반도체 산업의 2026년** 월별 흐름과 사건별 기사 보기를 먼저 검증합니다. 한경이 제공한 기사와 원문 링크만 쓰며, 기사 본문은 저장하지 않고 원문으로 이동시킵니다.

| 구분 | 기능 |
| --- | --- |
| Must | 관심 산업 설정, 로그인, 2026년 월별 흐름, 사건별 관련 기사, 근거 기사와 문구별 출처, 기간 핵심 변화 목록(‘가장 큰 변화’), 사건 요약, 사실·전망 구분, 사건 타임라인 |
| Should | 월 단위 기간 선택, 스크랩·보관함(메모, 폴더; MVP에 포함), 관심 키워드 저장·알림, 키워드 검색, 내 설정, 알림 설정 |
| Could | 연도를 넓힌 기간 선택 달력, 연결 이유 번역, 관심 기반 탐색, 분야별 영향 번역, ‘나와의 연결’, 맞춤 알림(뉴스레터 형식의 하루 트렌드 포함), 관련 쇼츠 보기 |
| Won't | 같은 흐름·반대 흐름 탭, 직무에서 시작하기, 기사 전문 재게시, 자동 진로 판정 |

**로그인 먼저** — MVP는 로그인 후에 시작합니다(카카오·Google·이메일). 로그인 없이 둘러보는 범위는 정하지 못해, 먼저 로그인하는 방식으로 두었습니다.

**1차 구현 범위 (팀 결정, 2026.12.17)**
- 지금 코드의 로그인은 목업입니다. 실제 인증은 붙이지 않았고, 관심 산업·알림 설정·보관함은 이 기기(localStorage)에 저장합니다.
- GTM 이벤트는 핵심 9개(interest_save, key_change_click, monthly_events_view, issue_select, issue_detail_view, article_click, original_link_click, search, scrap_add)를 1차로 심고, 로그인 관련 이벤트를 포함한 나머지는 2차에서 추가합니다.

### 화면 구성

| 화면 | 역할 |
| --- | --- |
| 로그인 | 카카오·Google·이메일로 시작하기 |
| 관심 설정 | 산업 검색·복수 선택, 산업별 알림 켜기·끄기, 관심 키워드 저장 |
| 홈 · 전체 산업 | 로그인 후 첫 화면이자 일일 알림이 연결되는 화면. 산업별 최근 주요 뉴스(관심 산업이 가장 위). 편집자 확인 전의 최근 기사임을 월별 흐름과 구분해 표시 |
| 홈 · 산업 흐름 | ‘가장 큰 변화’ 목록, 키워드 검색, ‘월별 주요 사건’ 진입, ‘전체 산업’으로 이동 |
| 월별 주요 사건 | 달마다 주요 사건 기본 3개(더 보기), 월 단위 기간 선택 |
| 사건 상세 | 기준일, 사건 요약(핵심 변화·변화 배경·향후 전망), 사건 타임라인, ‘n월 기사만 보기’ |
| 관련 뉴스 흐름 | 사건 관련 기사를 큰 흐름 몇 개로 묶은 목록 |
| 기사 상세 | 사실·맥락·영향 요약, 원문 보기 |
| 검색 결과 | 키워드가 주제인 사건·기사 (기본 범위: 선택한 산업) |
| 보관함 | 스크랩, 폴더, 메모 |
| 내 설정 (Should) | 구독 산업 관리, 산업 추가, 알림 방식과 시간 |
| 알림 설정 (Should) | 알림을 켠 산업, 받는 방식(즉시·일일 묶음), 받을 시간 |

```mermaid
flowchart LR
    L[로그인] --> A[관심 설정]
    A --> H0[홈 · 전체 산업]
    H0 <--> B[홈 · 산업 흐름]
    N[일일 알림] -.-> H0
    B --> C[월별 주요 사건]
    C --> D[사건 상세]
    D --> E[관련 뉴스 흐름]
    D --> F[기사 상세]
    E --> F
    F --> G[원문]
    D -.스크랩.-> H[보관함]
```

### 꼭 지킬 원칙

- **흐름은 시간 순서만 보여줍니다.** 앞 사건이 뒤 사건의 원인이라고 단정하지 않고, 사건 사이에 원인 화살표를 그리지 않습니다.
- **근거 없는 내용은 채우지 않습니다.** 관련 기사가 없으면 무관한 인기 기사로 채우지 않고, 기준에 못 미치는 사건으로 개수를 채우지 않습니다.
- **사실·분석·전망을 구분해 표시합니다.** AI가 쓴 요약에는 ‘AI 요약’ 표시와 기준일, 문장별 근거 번호를 붙입니다.
- **월별 흐름은 편집자가 확인해 한 달에 한 번 갱신합니다.** ‘전체 산업’ 홈의 최근 기사는 편집자 확인 전이므로 월별 흐름과 구분해 보여줍니다.
- 주요 사건 선정 기준은 [PRD 7장](docs/00-vision/prd.md#7-산업별-주요-사건-선정-기준)을 따릅니다. 기사 수와 클릭 수는 선정 기준이 아닙니다.

### 주요 문서

| 문서 | 위치 |
| --- | --- |
| PRD (2026.12.17, 12.18 반영본) | [docs/00-vision/prd.md](docs/00-vision/prd.md) |
| MVP 구현 계획 | [docs/04-architecture/mvp-implementation-plan.md](docs/04-architecture/mvp-implementation-plan.md) |
| AS-IS 검증 인터뷰 정리 | [docs/00-vision/interviews/as-is-interview-summary.md](docs/00-vision/interviews/as-is-interview-summary.md) |
| 디자인 시스템 v1.5 (TREND DIG) | [docs/03-design/DESIGN-SYSTEM-v1.5.md](docs/03-design/DESIGN-SYSTEM-v1.5.md) |
| 페르소나 (조현수) | [docs/08-research/persona/](docs/08-research/persona/) |
| 설문·Maze 결과와 리서치 | [docs/08-research/](docs/08-research/) |
| 아키텍처 · ADR | [docs/04-architecture/](docs/04-architecture/) |

## 시작하기

```bash
npm install
cp .env.example .env.local
npm run dev        # http://localhost:3000
```

| 명령 | 설명 |
| --- | --- |
| `npm run dev` | 개발 서버 |
| `npm run build` | 프로덕션 빌드 |
| `npm run lint` | ESLint |
| `npm test` | 단위 테스트 (흐름 묶기·검색·근거 번호) |
| `npm run seed` | 예전 반도체 목업을 Supabase 에 넣기 (서비스 키 필요). **지금 서비스 DB 에는 실행하지 않음** |
| `npm run ai:precompute` | 사건 요약을 Gemini 로 미리 만들기. 기본은 미리보기(확인용 CSV 만), `--write` 로 저장, `--source <기사 본문 파일>` 로 RAG 재료 보강 |

## TRANDIG MVP

계획은 [`docs/04-architecture/mvp-implementation-plan.md`](docs/04-architecture/mvp-implementation-plan.md) 를 따릅니다.

- **키 없이 실행됩니다.** `.env.local` 이 비어 있으면 `src/data/fallback/ai.json`(AI·모빌리티 사건 57개, 기사 296건)으로 모든 화면이 동작합니다.
- **Supabase 연결:** Supabase SQL Editor 에서 `supabase/schema.sql` 을 실행 → `.env.local` 에 `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` 입력. 데이터는 SQL 로 넣습니다(AI 기사 296건).
- **AI 요약:** `GEMINI_API_KEY` 가 있으면 사건 화면을 열 때 서버가 Gemini 로 요약을 만들고 'AI 요약 · 검토 전'으로 표시합니다. 사건마다 하루 동안 결과를 저장해 다시 쓰고, 실패하면 저장된 요약을 보여줍니다.
- **키는 모두 서버 전용입니다.** 어떤 키에도 `NEXT_PUBLIC_` 을 붙이지 않습니다. 화면은 서버에서 데이터를 읽고, 브라우저에는 키가 내려가지 않습니다.
- **로그인은 목업입니다.** 관심 산업·알림 설정·보관함은 이 기기(localStorage)에 저장하고, 둘러보기 설정은 탭을 닫으면 사라집니다(sessionStorage).

| 화면 | 경로 |
| --- | --- |
| 로그인 · 관심 설정 | `/login`, `/onboarding` |
| 홈 (산업 흐름 / 전체 산업) | `/` |
| 월별 주요 사건 | `/timeline?industry=ai&month=2026-12` |
| 사건 상세 · 관련 뉴스 흐름 | `/events/[id]`, `/events/[id]/related` |
| 기사 상세 · 검색 · 보관함 | `/articles/[id]`, `/search?q=`, `/library` |

## 폴더 구조

```
HK06_Agile01/
├── .github/
│   ├── ISSUE_TEMPLATE/          # 사용자 스토리 · 버그 · 태스크 이슈 템플릿
│   ├── workflows/ci.yml         # PR/푸시 시 lint + build
│   └── pull_request_template.md # PR 체크리스트 (DoD 연동)
├── docs/                        # 📋 애자일 프로세스 산출물
│   ├── 00-vision/               # 제품 비전, PRD, 인터뷰 정리(interviews/)
│   ├── 01-product-backlog/      # 제품 백로그, DoR/DoD
│   ├── 02-sprints/sprint-NN/    # 스프린트 계획 · 리뷰
│   ├── 03-design/               # 와이어프레임, UI 시안, 디자인 시스템
│   ├── 04-architecture/         # 아키텍처, ADR(의사결정 기록)
│   ├── 05-meetings/daily-scrum/ # 데일리 스크럼 기록
│   ├── 06-retrospectives/       # 회고 (KPT)
│   ├── 07-release-notes/        # 릴리스 노트
│   ├── 08-research/<주제>/      # 리서치 문서 (예: persona/), 폴더명은 영어
│   └── templates/               # 위 문서들의 템플릿
├── public/                      # 정적 파일
├── src/                         # 💻 애플리케이션 코드
│   ├── app/                     # Next.js App Router (라우트)
│   │   ├── (auth)/              # 인증 관련 라우트 그룹
│   │   ├── (main)/              # 메인 서비스 라우트 그룹
│   │   └── api/                 # Route Handlers (예: /api/health)
│   ├── components/
│   │   ├── ui/                  # 버튼·입력 등 공통 UI
│   │   └── layout/              # Header, Footer 등 레이아웃
│   ├── features/                # 기능(사용자 스토리/에픽) 단위 모듈
│   ├── hooks/                   # 공통 커스텀 훅
│   ├── lib/                     # 유틸리티, 설정
│   ├── services/                # API 클라이언트
│   ├── store/                   # 전역 상태
│   ├── types/                   # 공통 타입
│   ├── constants/               # 상수
│   └── styles/                  # 추가 스타일
└── tests/
    ├── unit/
    └── e2e/
```

## 애자일 작업 흐름

1. **백로그** – 사용자 스토리를 GitHub Issue(`사용자 스토리` 템플릿)로 만들고 `docs/01-product-backlog/backlog.md` 에 우선순위를 정리합니다.
2. **스프린트 계획** – `docs/templates/sprint-planning.md` 를 `docs/02-sprints/sprint-NN/planning.md` 로 복사해 목표와 스토리를 확정합니다.
3. **개발** – 스토리마다 브랜치를 만들고 PR을 올립니다. 코드는 `src/features/<기능>` 에 모읍니다.
4. **데일리 스크럼** – `docs/05-meetings/daily-scrum/YYYY-MM-DD.md`
5. **스프린트 리뷰 · 회고** – `sprint-NN/review.md`, `docs/06-retrospectives/sprint-NN.md`

### 브랜치 · 커밋 규칙

- 브랜치: `feature/US-001-login`, `fix/BUG-012-header`, `chore/...`, `docs/...`
- 커밋: `feat: 로그인 폼 추가 (#12)` — `feat` · `fix` · `docs` · `style` · `refactor` · `test` · `chore`
- `main` 에는 PR 리뷰 후 머지합니다.
