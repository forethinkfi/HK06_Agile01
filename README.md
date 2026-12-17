# HK06_Agile01

React · Next.js(App Router, TypeScript, Tailwind CSS) 기반 프로젝트이며, 애자일(스크럼) 프로세스 산출물을 같은 저장소의 `docs/` 에서 함께 관리합니다.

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
| `npm run seed` | 목업 데이터를 Supabase 에 넣기 (서비스 키 필요) |
| `npm run ai:precompute` | 사건 요약을 Gemini 로 미리 만들기. 기본은 미리보기(확인용 CSV 만), `--write` 로 저장, `--source <기사 본문 파일>` 로 RAG 재료 보강 |

## TRANDIG MVP

계획은 [`docs/04-architecture/mvp-implementation-plan.md`](docs/04-architecture/mvp-implementation-plan.md) 를 따릅니다.

- **키 없이 실행됩니다.** `.env.local` 이 비어 있으면 `src/data/mock` 의 Figma 데이터(반도체 사건 6개, 기사 32건)로 모든 화면이 동작합니다.
- **Supabase 연결:** Supabase SQL Editor 에서 `supabase/schema.sql` 을 실행 → `.env.local` 에 `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` 입력 → `npm run seed`.
- **AI 요약:** `GEMINI_API_KEY` 가 있으면 사건 화면을 열 때 서버가 Gemini 로 요약을 만들고 'AI 요약 · 검토 전'으로 표시합니다. 사건마다 하루 동안 결과를 저장해 다시 쓰고, 실패하면 저장된 요약을 보여줍니다.
- **키는 모두 서버 전용입니다.** 어떤 키에도 `NEXT_PUBLIC_` 을 붙이지 않습니다. 화면은 서버에서 데이터를 읽고, 브라우저에는 키가 내려가지 않습니다.
- **로그인은 목업입니다.** 관심 산업·알림 설정·보관함은 이 기기(localStorage)에 저장하고, 둘러보기 설정은 탭을 닫으면 사라집니다(sessionStorage).

| 화면 | 경로 |
| --- | --- |
| 로그인 · 관심 설정 | `/login`, `/onboarding` |
| 홈 (산업 흐름 / 전체 산업) | `/` |
| 월별 주요 사건 | `/timeline?industry=semiconductor&from=2026-01&to=2026-04` |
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
│   ├── 00-vision/               # 제품 비전, 페르소나
│   ├── 01-product-backlog/      # 제품 백로그, DoR/DoD
│   ├── 02-sprints/sprint-NN/    # 스프린트 계획 · 리뷰
│   ├── 03-design/               # 와이어프레임, UI 시안
│   ├── 04-architecture/         # 아키텍처, ADR(의사결정 기록)
│   ├── 05-meetings/daily-scrum/ # 데일리 스크럼 기록
│   ├── 06-retrospectives/       # 회고 (KPT)
│   ├── 07-release-notes/        # 릴리스 노트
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
