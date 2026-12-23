# TRANDIG GA4·GTM 측정 문서

> 2026-12-18 계획 작성 · 2026-12-22 현재 앱에 맞춰 고침 · 대상: https://hk06-agile01-n.onrender.com · 상태: **적용됨** (GTM 버전 3 게시, 운영 주소에서 전송 확인)
>
> 이 문서는 지금 코드가 실제로 보내는 것만 적는다. 아직 만들지 않은 항목은 8장 "추후 후보"에 있다.

## 1. 목적

PRD 9장의 검증 지표를 실제 사용 데이터로 보조한다. **클릭 수만으로 성공을 판단하지 않는다**(PRD).

| PRD 지표 | GA4 로 볼 수 있는가 | 쓰는 이벤트 |
| --- | --- | --- |
| 흐름 이해 성공률 | ❌ 사용자 테스트 전용 | — |
| 자발적 기사 열람률 | △ 근사치: 월별 뉴스를 본 세션 중 기사를 연 세션 | `page_view`(timeline) → `evidence_article_open` |
| 복수 사건 탐색률 | △ 서로 다른 `news_event_id` 를 2개 이상 연 세션. 6장의 주의 참고 | `evidence_article_open`, `flow_event_open` |
| 전망 오인율 | ❌ 사용자 테스트 전용 | — |

### 원칙

- **검색어를 보내지 않는다.** 메모, 폴더 이름, 기사 제목·본문, 이메일·이름도 보내지 않는다. 내 설정 화면에 "검색어·메모·기사 내용은 보내지 않아요"라고 안내하고 있으므로, 이 원칙을 바꾸려면 안내 문구부터 함께 바꿔야 한다.
- 보내는 것은 화면 종류, 산업·사건·기사 ID, 달, 목록 순서와 개수다.
- 주소와 참조 주소는 물음표 뒤(쿼리)를 떼고 보낸다. 검색어가 주소(`?q=`)에 들어 있기 때문이다.
- 한 동작에 이벤트 하나. 다시 그려지거나 새로고침·뒤로 가기로 돌아온 것은 선택으로 세지 않는다.

---

## 2. 구조

```
앱(Next.js) ── dataLayer.push({event, ...params}) ──▶ GTM 컨테이너 ──▶ GA4 속성
                (src/lib/analytics.ts 의 track())      (태그·트리거·변수)
```

| 항목 | 현재 상태 |
| --- | --- |
| GTM 설치 | `src/app/layout.tsx` 에 `next/script` 로 직접 넣는다. GTM 보다 먼저 `gtag('set', {send_page_view:false})` 를 걸어 자동 페이지뷰를 막는다 |
| 컨테이너 ID | 서버 환경 변수 `GTM_ID` (`src/lib/gtm.ts`). 비었거나 `GTM-…` 형식이 아니면 GTM 을 싣지 않는다. 로컬에서는 비워 두어 데이터가 섞이지 않게 한다 |
| 이벤트 전송 | 모든 화면이 `track()` 하나를 쓴다. 이벤트마다 파라미터 11개를 전부 넣고 해당 없는 값은 `undefined` 로 지운다 (GTM 이 앞 이벤트의 값을 이어 쓰는 것을 막는다) |
| 화면 부품 | `src/components/analytics/Analytics.tsx`: `ScreenView`, `TrackedLink`, `EventOpenTracker`, `ArticleOpenTracker`, `SelectionGuard` |
| 개발·운영 분리 | GA4 웹 스트림은 운영 1개. 팀 검수 기록은 세션 시작 시각으로 나눠 분석에서 뺀다 |
| 이용 안내 | `GTM_ID` 가 있을 때만 내 설정 화면의 서비스 안내에 Google 애널리틱스 사용 문구가 나온다 |

---

## 3. 이벤트 (4개)

| 이벤트 | 언제 | 파라미터 |
| --- | --- | --- |
| `page_view` | 화면이 표시될 때 1회. 같은 경로에서 달·탭·검색어처럼 쿼리만 바뀌면 다시 보내지 않는다. 로그인이 필요한 월별 뉴스·월 기사 모아보기·놓친 소식·브리핑·사건·관련 기사·검색 화면은 회원에게 보일 때만 센다 | `screen_type`, `industry_id`(해당 화면만), `flow_year`(월별 뉴스·월 기사 모아보기만) |
| `evidence_article_open` ★ | 월별 뉴스, 키워드 검색 결과, 사건, 관련 기사 화면에서 사건에 연결된 기사를 골라 기사 화면이 열릴 때 1회 | `news_event_id`, `article_id`, `origin` |
| `flow_event_open` | 기사 화면의 '흐름에서 보기' 등으로 고른 사건 화면이 열릴 때 1회 | `industry_id`, `flow_year`, `news_event_id`, `event_month`, `origin`, `list_position`(월별 목록일 때만), `evidence_count` |
| `month_events_expand` | 월별 주요 뉴스의 '더보기'로 펼칠 때. 접을 때는 보내지 않는다 | `industry_id`, `flow_year`, `event_month`, `hidden_count`, `hidden_individual_count` |

★ = GA4 핵심 이벤트로 지정할 후보

전체 기사 목록에서 연 기사, 스크랩, 검색 실행, 원문 보기, 로그인, 온보딩 저장은 별도 이벤트가 없다. 화면 조회(`page_view`)로만 남는다.

### 출발 위치를 정하는 방법

상세 화면 주소만으로는 어디서 왔는지 알 수 없다. 그래서 링크를 누를 때 일회성 선택 기록(sessionStorage `trandig.ga.selection`)을 남기고, 그 대상 화면이 열리면 기록을 지우면서 이벤트를 한 번 보낸다. 다른 화면에 도착했거나 60초가 지났으면 버린다.

---

## 4. 파라미터

| 파라미터 | 값 예 | 설명 |
| --- | --- | --- |
| `screen_type` | `login` `onboarding` `articles` `timeline` `month_articles` `missed` `briefing` `event` `related_flow` `article` `search` `library` `my` | 화면 종류. `timeline` 은 하단 탭 '월별 뉴스'. `home` 은 코드에 이름만 남아 있고 쓰는 화면이 없다 |
| `industry_id` | `ai` / `auto` | 산업 |
| `flow_year` | `2026` | 보고 있는 달의 연도. 기사 화면에서 사건으로 갈 때는 그 기사 날짜의 연도 |
| `news_event_id` | `hk-T27` | 사건 ID |
| `event_month` | `2026-10` | 사건의 달, 또는 펼친 달 |
| `origin` | 아래 표 | 어디서 골랐는지 |
| `list_position` | `4` | 그달 목록의 순서 (1부터) |
| `hidden_count` | `14` | '더보기'를 누르기 전 숨어 있던 뉴스 수 |
| `hidden_individual_count` | `14` | 지금은 묶음 카드가 없어 `hidden_count` 와 항상 같다 |
| `evidence_count` | `10` | 사건에서 열 수 있는 서로 다른 기사 수 |
| `article_id` | `2026122241147` | 기사 ID |

`origin` 값:

| 이벤트 | 값 | 뜻 |
| --- | --- | --- |
| `evidence_article_open` | `monthly_list` | 월별 주요 뉴스, 키워드 검색 결과의 월별 목록 |
| | `month_tab` | 사건 화면의 'n월 기사만 보기' 탭 |
| | `timeline_step` / `sources` | 관련 기사 화면에서 단계에 속한 기사 / 그 밖의 출처 기사 |
| `flow_event_open` | `article_detail` | 기사 화면의 '흐름에서 보기' |
| | `monthly_list` | 월별 목록에서 연결된 기사가 없는 사건을 고름 (지금 데이터에는 없음) |

`highlights` 와 `related_flow` 는 코드에 이름만 남아 있고 지금은 보내지 않는다.

---

## 5. GTM·GA4 설정

실제 컨테이너 ID 와 측정 ID 는 이 문서에 적지 않는다. Render 환경 변수와 GTM 에서 확인한다.

### GTM (게시 버전 3)

| 태그 | 종류 | 트리거 | 보내는 값 |
| --- | --- | --- | --- |
| 기본 태그 | Google 태그 | Initialization - All Pages | `send_page_view=false`, `page_location`, `page_referrer` |
| GA4 - 화면 조회 | GA4 이벤트 | `page_view` | `screen_type`, `industry_id`, `flow_year` |
| GA4 - 사건 열람 | GA4 이벤트 | `flow_event_open` | `industry_id`, `flow_year`, `news_event_id`, `event_month`, `origin`, `list_position`, `evidence_count` |
| GA4 - 월별 더 보기 | GA4 이벤트 | `month_events_expand` | `industry_id`, `flow_year`, `event_month`, `hidden_count`, `hidden_individual_count` |
| GA4 - 근거 기사 열람 | GA4 이벤트 | `evidence_article_open` | `news_event_id`, `article_id`, `origin` |

- 데이터 영역 변수는 4장의 파라미터마다 하나씩 11개다.
- `page_location` 과 `page_referrer` 는 다섯 태그 모두 쿼리를 뗀 주소를 만드는 자바스크립트 변수를 쓴다.
- 파라미터를 새로 만들면 `src/lib/analytics.ts` 의 `PARAM_KEYS`, GTM 변수와 태그, GA4 맞춤 측정기준을 함께 고쳐야 한다.

### GA4 (2026-12-18 설정 기록)

| 항목 | 값 |
| --- | --- |
| 향상된 측정 | 브라우저 기록 기반 페이지 변경, 사이트 검색, 스크롤은 끔 (앱 이벤트와 겹치거나 검색어가 넘어가지 않게) |
| 데이터 수정 | URL 쿼리 `q`, `from` 을 가림 |
| 맞춤 정의 | 측정기준 7개, 측정항목 4개 |

---

## 6. 분석할 때 주의

1. **월별 뉴스를 누르면 사건이 아니라 기사가 열린다.** 와이어프레임 v2 부터 바뀌었다. 그래서 월별 목록에서 고른 것은 `flow_event_open` 이 아니라 `evidence_article_open`(`origin=monthly_list`)으로 세야 한다. 예전 계획대로 `flow_event_open`(`monthly_list`)만 보면 0건으로 나온다.
2. **'더보기'로 펼친 뒤 4번째 이후 뉴스를 열었는지는 지금 알 수 없다.** `evidence_article_open` 에 `list_position` 과 `event_month` 가 없기 때문이다. 펼친 횟수까지만 볼 수 있다. 필요하면 8장 1번을 먼저 한다.
3. **월별 뉴스와 키워드 검색 결과가 같은 `monthly_list` 로 온다.** 구분하려면 같은 세션에서 그 기사의 `page_view`(`article`)보다 앞선 화면이 `timeline` 인지 `search` 인지 본다. 기사 화면의 `page_view` 가 `evidence_article_open` 보다 먼저 기록되므로 바로 앞 기록만 보면 `article` 이 나온다.
4. **`screen_type` 이 있는 `page_view` 만 센다.** 12월 18일 점검 때 첫 로드에 `screen_type` 이 없는 자동 `page_view` 가 1건 더 들어온 적이 있다.
5. 팀이 운영 주소에서 눌러 본 기록도 함께 쌓인다. 검수가 끝난 시각을 적어 두고 그 뒤에 시작한 세션만 분석한다.
6. 프로젝트 기간이 짧아 비율보다 건수를 중심으로 본다. GA4 보고서는 24~48시간 늦게 반영된다.

---

## 7. 점검 목록

- [ ] 화면을 옮길 때마다 `screen_type` 이 있는 `page_view` 가 한 번씩만 들어온다
- [ ] 월별 뉴스 → 기사 → '흐름에서 보기' → 사건 순서로 누르면 `evidence_article_open`(`monthly_list`), `flow_event_open`(`article_detail`)이 한 번씩 들어온다
- [ ] '더보기'를 누르면 `month_events_expand` 가 들어오고, '접기'에는 들어오지 않는다
- [ ] 새로고침과 뒤로 가기에는 선택 이벤트가 다시 들어오지 않는다
- [ ] 검색한 뒤 전송된 주소(`dl`)와 참조 주소(`dr`)에 `?` 와 검색어가 없다
- [ ] `GTM_ID` 가 없는 로컬에서는 GTM 요청이 나가지 않는다

---

## 8. 추후 후보 (아직 만들지 않음)

| 순서 | 후보 | 답하려는 질문 |
| --- | --- | --- |
| 1 | `evidence_article_open` 에 `list_position`, `event_month`, `industry_id` 추가 | 펼친 뒤 4번째 이후 뉴스까지 보는가 (6장 2번) |
| 2 | 원문 보기 클릭 | 원문까지 확인하는가 |
| 3 | 스크랩 저장·해제 | 다시 볼 가치가 있는가 |
| 4 | 검색 실행 여부와 결과 수 (검색어는 제외) | 결과 없는 검색이 많은가 |
| 5 | 온보딩 저장, 로그인 | 첫 설정을 끝내는가 |
| 6 | 사건 탭 전환, AI 요약 열기·닫기 | 사건 화면에서 무엇을 보는가 |

정해야 할 것:

- `evidence_article_open` 을 GA4 핵심 이벤트로 지정할지
- 세션 순서까지 보려면 BigQuery 내보내기를 연결할지
- 사용자 테스트 참가자를 따로 표시할 방법 (예: 링크에 `utm_source=ut`)
