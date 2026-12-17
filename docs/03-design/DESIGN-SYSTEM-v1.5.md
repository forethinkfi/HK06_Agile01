# TREND DIG — Design System v1.5

2026.12.17 · Editorial Highlight · Atomic Design System

## 00. Design Concept

- 잡지, 스크랩, 인쇄물의 느낌을 살린 랜딩과 정돈된 세부 화면.
- 콘텐츠는 종이처럼, 인터랙션은 부드럽게.
- 파란 직사각형은 행동 안내와 이슈 상세의 기준 월을 표시한다. 재사용 탭은 레이블 아래 차콜 밑줄로 선택을 표시한다.
- 주요 뉴스 요약은 상·하단이 찢어진 종이 표현을 사용한다.

## 01. Foundations

### Color

| Role | HEX |
|---|---|
| Paper White | #F5F5F3 |
| Editorial Charcoal | #292D32 |
| Cobalt Blue | #3155D9 |
| Highlight Yellow | #FFD84D |

권장 브랜드 비율 60:30:7:3 (실측 면적 아님).

#### Primitive

| Scale | Neutral | Cobalt | Yellow |
|---|---|---|---|
| 50 | #FFFFFF | #F3F5FF | #FFFBEA |
| 100 | #F5F5F3 | #E9EEFF | #FFF3C4 |
| 200 | #EAEAE8 | #CAD5FC | #FFE891 |
| 300 | #DDDEDC | #A3B5F5 | #FFD84D |
| 400 | #B5B7BA | #7891ED | #F2C52E |
| 500 | #898D92 | #3155D9 | #DDB01C |
| 600 | #656A70 | #2445B8 | #B89015 |
| 700 | #45494E | #1E3691 | #917011 |
| 800 | #292D32 | #172866 | #6D530C |
| 900 | #191919 | #101A40 | #453508 |

#### Semantic

| Token | HEX | 용도 |
|---|---|---|
| background/default | #F5F5F3 | 앱 배경 |
| background/surface | #FFFFFF | 패널, 기사 카드 |
| background/inverse | #292D32 | 반전 영역 |
| text/primary | #292D32 | 제목, 본문 |
| text/secondary | #656A70 | 설명 |
| text/tertiary | #73777D | 보조 정보 |
| text/inverse | #FFFFFF | 반전 텍스트 |
| action/default | #292D32 | 프라이머리 버튼 |
| action/pressed | #45494E | 등록된 터치 색상. 버튼의 Pressed 변형 및 연결은 확인 필요 |
| action/secondary | #FFFFFF | 보조 버튼 |
| action/disabled | #DDDEDC | 비활성 |
| action/link | #3155D9 | 링크, 현재 CTA 배경 |
| action/selected | #292D32 | 활성 탭 밑줄. 산업 칩 선택형 배경은 `background/inverse`에 연결 |
| action/guide/marker | #3155D9 | 행동 안내 마커 |
| action/guide/text | #292D32 | 행동 안내 문구 |
| highlight/default | #FFD84D | 핵심 정보 강조 |
| highlight/soft | #FFF3C4 | 강조 배경 |
| highlight/text | #292D32 | 강조 텍스트 |
| sentiment/positive/default | #21792C | 긍정 의견 |
| sentiment/positive/soft | #EBF6EB | 긍정 배경 |
| sentiment/negative/default | #A73D3A | 부정 의견 |
| sentiment/negative/soft | #FFEEEC | 부정 배경 |
| border/default | #CCCCCC | 테두리 색상 |
| icon/primary | #292D32 | 기본 아이콘 색상 |
| icon/accent | #3155D9 | 강조 아이콘 색상 |
| shadow/color | #3155D9 · 5% | 기본 그림자 색상 |

Primitive green/default, green/soft, red/default, red/soft는 각각 위 sentiment의 대응 색상을 사용한다. 모바일은 Hover를 사용하지 않는다. Pressed 밝기 변화는 기존 설계 방향이며 용도별 버튼에 적용하는 색과 동작은 검증이 필요하다. 긍부정과 사실·분석·전망 및 시스템 상태는 혼용하지 않는다.

### Typography

제목 및 Display: Gmarket Sans. 본문 및 UI: Pretendard. 현재 컴포넌트와 등록된 Type 스타일은 Noto Sans KR을 사용한다. Gmarket Sans와 Pretendard는 적용 목표 폰트로 기록한다.

| Token | Size | Weight | Line height | Letter spacing |
|---|---:|---:|---:|---:|
| display/large | 40 | 700 | 52 | -3% |
| display/medium | 32 | 700 | 42 | -2% |
| display/small | 24 | 500 | 34 | -2% |
| heading/large | 28 | 700 | 38 | -2% |
| heading/medium | 24 | 700 | 32 | -2% |
| heading/small | 20 | 700 | 32 | -1% |
| heading/xsmall | 18 | 700 | 26 | 0% |
| heading/section | 16 | 700 | 26 | -1% |
| body/large | 17 | 400 | 28 | 0% |
| body/medium | 16 | 400 | 26 | 0% |
| body/small | 14 | 400 | 22 | 0% |
| body/caption | 12 | 400 | 22 | 0% |
| label/large | 16 | 500 | 26 | 0% |
| label/medium | 14 | 500 | 22 | 0% |
| label/small | 12 | 500 | 18 | 0% |
| metadata/default | 12 | 400 | 18 | 0% |

### Radius

| Token | px | 용도 |
|---|---:|---|
| none | 0 | 기사 카드, 이미지, 마커 |
| sm | 4 | 칩, 라벨 |
| md | 8 | 버튼, 검색창, 드롭다운, 알림 행, 뉴스 흐름 카드 |
| lg | 12 | 기능성 패널 |
| xl | 16 | 모달, 바텀시트 |
| full | 999 | 원형 요소, 토글 |

### Column System

6 columns, Stretch, margin 20px, gutter 12px. 별도 픽셀 그리드 없음. 기존 기준 390 × 844px (콘텐츠 350px, 칼럼 48.33px). 신규 iPhone 16 화면 393 × 852px (콘텐츠 353px, 칼럼 약 48.83px).

### 레이아웃 정렬과 하단 행동 버튼

- 헤더, 본문, 카드, 구분선, 하단 버튼을 같은 콘텐츠 좌우 기준선에 맞춘다. 모바일 기본 좌우 여백은 20px이다.
- 같은 역할의 항목은 너비와 내부 여백을 통일한다. 관련 요소는 8–12px, 독립된 섹션은 16–24px 간격을 기본으로 하며 기존 화면별 규격을 우선 적용한다. 제목·본문·보조 정보의 위계는 타이포그래피 토큰으로 드러낸다.
- 다음 단계로 이동하거나 설정을 저장하는 기본 행동 버튼은 화면 가장 하단의 행동 영역에 배치한다. 콘텐츠 전체 너비, 높이 52px, 좌우 여백 20px, 하단 안전 영역 기준 여백 24px을 사용한다.
- 건너뛰기와 같은 보조 행동이나 안내 문구가 있으면 같은 하단 영역에 기본 버튼 위로 배치하고, 기본 버튼이 영역의 마지막 요소가 되게 한다.
- 본문이 길면 스크롤 영역과 하단 행동 영역을 분리한다. 스크롤 마지막 요소와 버튼이 겹치지 않도록 본문 하단 공간을 확보한다. 탭, 필터, 칩과 같은 화면 내부 조작은 관련 콘텐츠 근처에 둔다.

### Component Size

| Token | px |
|---|---:|
| button/sm | 32 |
| button/md | 44 |
| button/lg | 52 |
| icon/sm | 16 |
| icon/md | 20 |
| icon/lg | 24 |
| icon/xl | 32 |
| input/md | 44 |
| input/lg | 52 |
| chip/default | 46 |
| badge/default | 24 |
| toggle/width | 52 (등록 토큰), 60 (컴포넌트) |
| toggle/height | 28 |
| toggle/radius | 14 |
| toggle/knob | 20 (등록 토큰), 18 (컴포넌트) |
| navigation/top | 56 |
| navigation/bottom | 64 |
| touch/min | 48 × 48 |

`button/sm`과 `button/md`는 등록된 높이 토큰이다. 현재 라지·미디움·허그 버튼 크기 변형은 모두 `button/lg` 높이 52px을 사용한다. 미디움은 너비 170px로 연결되어 있다. 주요 CTA의 화면 배치는 위 하단 행동 영역 규칙을 적용한다. 기사 카드 높이는 콘텐츠에 맞춘다. 산업 선택 그리드의 칩은 현재 100 × 46px이다.

### Spacing

| Token | px |
|---|---:|
| none | 0 |
| xs | 4 |
| sm | 8 |
| md | 12 |
| lg | 16 |
| 20 | 20 |
| xl | 24 |
| 2xl | 32 |
| 3xl | 48 |

일반 콘텐츠 간격 12px, 기사 상세 섹션 20px, 뉴스카드 안쪽 16px, 뉴스카드 제목과 출처 사이 8px이 기본이다. 뉴스흐름 패널과 근거 요약 카드는 안쪽 12px을 쓴다.

### Border

0 / 1 / 2 / 4px. 기본 색 #CCCCCC. 버튼·칩·기사 카드·일반 패널은 기본 Stroke 없음. 현재 검색창·드롭다운·알림 설정 행은 Stroke 없이 화이트 배경과 기본 그림자를 사용한다. 등록된 폭 변수는 `border/width` 1px 및 `border/width-2` 2px이다.

### Iconography

Lucide Outline을 사용한다. 재사용 아이콘 세트는 24px 프레임을 사용하며 드롭다운 chevron-down은 20px 프레임이다. 확인한 컬러 변형의 선은 2px이며 블랙 #292D32, 블루 #3155D9, 화이트 #FFFFFF, 그레이 #DDDEDC를 쓴다. 현재 컬러 변형의 선은 각각 `semantic/action/default`, `semantic/action/link`, `semantic/action/secondary`, `semantic/action/disabled`에 연결되어 있다. 크기 토큰은 16 / 20 / 24px이 등록되어 있고, 32px은 문서상의 확장 규격이다.

### Shadow

shadow/default: Drop Shadow, X 0, Y 2, Blur 8, Spread 0, #3155D9 at 5%.

`box-shadow: 0px 2px 8px 0px rgba(49, 85, 217, 0.05);`

변수가 연결된 Figma 효과 스타일은 `TREND DIG/Shadow/Default`이다. 버튼, 검색창, 드롭다운, 알림 행, 뉴스카드가 사용한다. 제목 + 패널과 산업 선택 그리드는 같은 값의 별도 `Drop Shadow` 스타일을 사용한다.

## 02. 행동 안내와 이슈 상세 마커

| Property | Value |
|---|---|
| Marker width | 24px |
| Marker height | 4px |
| Marker color | #3155D9 |
| Marker radius | 0px |
| Gap | 12px |
| Text size | 16px |
| Text weight | 700 |
| Line height | 26px |
| Letter spacing | -1% |
| Text color | #292D32 |
| Alignment | Vertical Center |
| Stroke | None |
| Shadow | None |

위 표는 행동 안내 문구의 규격이다. ‘관심 산업을 골라주세요’처럼 사용자가 다음 행동을 해야 하는 영역의 시작점에 배치한다.

이슈 상세에서도 24 × 4px, 모서리 0px 마커를 공유한다.

| 용도 | 적용 규칙 |
|---|---|
| 기준 월 | 월 텍스트 왼쪽에 코발트 #3155D9 마커를 배치한다. 월 텍스트는 16px / 700 / 행간 32px이다. 기준일은 같은 행 오른쪽에 둔다. |
| 활성 탭 | 차콜 레이블 아래에 탭 전체 너비의 차콜 밑줄을 둔다. 컴포넌트 기준 너비 160px, 높이 38px, 밑줄 높이 4px, 레이블과의 간격 8px이다. 레이블은 `heading/section`, 밑줄은 `semantic/action/selected`를 사용한다. |
| 비활성 탭 | 최신 컴포넌트에 전용 변형이 없어 색상과 밑줄 규격은 확인이 필요하다. |

## 03. 주요 뉴스 요약 · 찢어진 종이 패널

05 ‘선택한 사건’의 ‘왜 일어났을까?’ 영역을 기준으로 한다. 주요 뉴스의 배경과 원인을 설명하는 요약 블록에 적용한다.

- 본문 위아래에 찢어진 종이 가장자리 이미지를 배치한다. 중앙은 텍스트가 읽히도록 비워두고, 요약 길이에 따라 하단 장식의 위치를 내린다.
- 종이 질감은 장식 레이어로 구현하고 접근성 트리에서 제외한다. 제목과 요약은 실제 텍스트로 표시한다.
- 월과 이슈 제목을 먼저 쓰고 배경 설명을 아래에 둔다. 현재 AI 요약 슬롯은 흰색이며 상하 24px, 좌우 16px, 항목 간격 12px이다. 장식 이미지는 상·하단에 겹쳐 배치한다. 제목과 본문 간격은 기존 화면 기준 8px이다.
- 현재 컴포넌트 제목은 18px / 500 / 행간 26px / 자간 -1%이고, 본문은 14px / 400 / 행간 22px이다.
- 요약 아래의 개별 기사는 기본 기사 카드 규격을 사용한다.

## 04. 이슈 상세 · 사건 전체 흐름

06-1을 기준으로 한다. iPhone 16 프레임은 393 × 852px, 좌우 여백은 20px, 콘텐츠 폭은 353px이다.

| 영역 | 규격 |
|---|---|
| 상단 | 뒤로가기 아이콘 20px, 산업 흐름 제목, 차콜 구분선 2px, 기준 월과 기준일 |
| 이슈 요약 | 흰색 직각 패널, 내부 여백 16px. 이슈 제목은 24px / 700 / 행간 32px과 노란 밑줄을 적용한다. 재사용 제목 + 패널의 자간은 -1%, 밑줄은 5px, 제목 행과 패널 슬롯 사이 간격은 24px이다. 기사 건수는 오른쪽에 코발트로 표시한다. |
| 근거 라벨 | 사실·분석·전망 순서로 배치한다. 재사용 태그는 기본 흰색, 강조 노란색을 제공한다. 화면에서 전망을 강조할 때 강조 변형을 사용한다. 라벨 모서리 4px, 라벨과 설명 사이 8px이다. |
| 보기 탭 | ‘사건 전체 흐름’과 ‘1월 기사만 보기’를 배치하고 §02의 선택 상태를 적용한다. 이 화면에서는 ‘사건 전체 흐름’이 선택돼 있다. 구현 시 선택 상태를 접근성 속성으로 제공한다. |
| 타임라인 | 흰색 직각 패널, 내부 여백 16px. 왼쪽에 12 × 12px 표식과 2px 연결선, 오른쪽 16px 간격을 두고 사건 카드를 배치한다. 표식과 연결선의 간격은 4px이다. 전망으로 이어지는 구간은 점선으로 표시한다. |
| 기본 사건 카드 | 배경 #F5F5F3, 모서리 8px, 내부 여백 12px, 카드 간격 8px. 상단에 사건 상태·날짜와 코발트 기사 건수(12px / 행간 18px), 하단에 사건 제목(14px / 500 / 행간 22px)을 배치한다. 컴포넌트 예시는 293 × 72px이다. |
| 선택한 사건 카드 | 배경 #FFD84D를 사용하고 왼쪽 표식에 체크를 더한다. 화면에서 ‘선택한 사건’ 상태를 함께 표기한다. 재사용 패널의 선택 변형은 기존 상태·날짜·기사 건수 구조를 공유한다. |
| 전망 카드 | 중립 배경에 노란 ‘전망’ 라벨과 코발트 ‘근거’ 링크를 배치한다. |

## 05. 재사용 컴포넌트

| 컴포넌트 | 구성 및 적용 규칙 |
|---|---|
| 버튼 용도 | 프라이머리 차콜 #292D32 / 흰 글자, CTA 코발트 #3155D9 / 흰 글자, 세컨더리 흰색 / 차콜 글자. 화면 하단의 주요 다음 행동에 CTA 변형을 사용한다. |
| 버튼 크기 | 라지 353px(393px 화면 예시), 미디움 170px, 허그는 내용 너비(샘플 126px). 공통 높이 52px, 모서리 8px, 좌우 패딩 16px, 아이콘과 레이블 간격 8px, 레이블 16px / 500 / 행간 26px, 기본 그림자. 좌·우 24px 아이콘은 각각 표시 속성이 있다. |
| 검색 / 드롭다운 / 알림 행 | 공통 샘플 353 × 52px, 모서리 8px, 좌우 패딩 16px, 요소 간격 12px, 흰 배경, 기본 그림자. 검색은 보조색 플레이스홀더와 24px 검색 아이콘, 드롭다운은 선택값과 20px chevron-down, 알림 행은 레이블과 토글을 배치한다. |
| 토글 | 실측 60 × 28px, 반경 14px, 흰 손잡이 18px, 좌우 패딩과 요소 간격 4px. 두 변형은 손잡이 위치가 다르며 둘 다 회색 트랙과 ‘끔’ 레이블을 사용한다. 켬 상태의 문구·색과 상태 전환은 확정이 필요하다. |
| 산업 선택 칩 | 100 × 46px, 반경 4px. 기본은 종이색 배경·차콜 14px Regular, 선택형은 차콜 배경·종이색 14px Medium이다. 두 상태 모두 행간은 22px이다. |
| 산업 선택 그리드 / 페이지 표시 | 현재 그리드 샘플은 3열 × 3행, 칩 사이 간격 12px, 그리드와 표시기 사이 24px이다. 페이지 표시기는 1·2·3페이지 변형을 제공한다. 활성 24 × 4px, 나머지 4 × 4px, 간격 8px, 차콜 및 완전한 라운드를 사용한다. |
| 태그 | 기본 화이트, 강조 #FFD84D. 높이 22px, 좌우 6px·상하 2px 패딩, 반경 4px, 레이블 12px / 500 / 행간 18px. |
| 뉴스카드 | 개별 기사에 사용한다. 흰 배경, 직각, 패딩 16px, 내부 간격 8px과 기본 그림자. 제목 18px / 700 / 행간 26px, 매체·날짜 12px / 400 / 행간 18px. 폭 350px은 샘플이다. |
| 뉴스 카드 - 사실,원인,전망요약 | 태그·매체·날짜·파란 원문 링크를 상단에 두고 기사 제목을 아래에 둔다. 배경 #F5F5F3, 모서리 8px, 패딩 및 행 간격 12px, 제목 18px / 700 / 행간 26px / 자간 -1%. |
| 제목 + 패널 | 흰색 직각 컨테이너에 밑줄을 적용한 이슈 제목, 코발트 기사 건수, 콘텐츠용 패널 슬롯을 둔다. 패딩 16px, 제목 행과 슬롯 사이 간격 24px이다. |
| 뉴스 흐름 타임라인 및 패널 | 타임라인 줄과 뉴스흐름 패널을 조합한다. 카드 및 타임라인 줄의 기본·선택형을 함께 적용한다. 상세 값은 §04를 따른다. |
| AI 요약 | 찢어진 종이 장식의 상·하단 사이에 여러 사건 요약을 담는 슬롯을 둔다. 상세 값은 §03을 따른다. |

## 06. Atomic Design Architecture

| Level | Elements |
|---|---|
| Foundations | Color, Typography, Radius, Layout, Size, Spacing, Border, Iconography, Shadow |
| Atoms | Text, Action Marker, Button, Icon, Input, Chip, Badge, Checkbox, Toggle, Image, Divider |
| Molecules | Action Guide, Timeline Card, Evidence Label, Search Bar, Industry Chip, Notification Item, Article Card, Source Information, Pagination Indicator |
| Organisms | Login Form, Industry Selection Panel, Event Selection, View Tabs, Notification Settings, Industry Timeline, Issue Timeline, AI Summary, Torn Paper News Summary, Article List, CTA Area |
| Templates | Login, Interest Setup, Industry Timeline, Event Selection, Selected Events, Issue Detail |
| Pages | 실제 콘텐츠 적용 화면 |

Primitive → Semantic → Component Token (필요시) → Atoms → Molecules → Organisms → Templates → Pages.

분류는 문서상의 구축 방향이다. Figma의 색상 변수는 `primitive/…`와 `semantic/…`, 텍스트 스타일은 `TREND DIG / Type / …`, 페인트 스타일은 `TREND DIG / Color / …` 경로를 사용한다.

## 07. 변경 및 검증

- v1.1: 차콜 CTA, 화이트 패널, 46px 칩, 20px spacing, #CCCCCC border, 코발트 5% shadow, 실제 화면 기반 타이포그래피.
- v1.2: Action Guide 토큰 및 사용 규칙 추가, iPhone 16 화면 규격 병기.
- v1.4: 콘텐츠 정렬과 화면 하단 기본 행동 버튼 규칙 추가.
- v1.3: 05의 주요 뉴스 요약 패널과 06-1의 이슈 상세·타임라인 규격 추가.
- v1.5에서는 컴포넌트의 버튼 용도·너비, 활성 탭, 토글, 입력류, 칩·페이지 표시, 태그·기사 카드, 타임라인, AI 요약을 반영했다.
- 일부 레이어는 값을 직접 지정하고 있다. 제목 + 패널의 제목·밑줄, 근거 요약 카드의 제목·배경, 뉴스카드의 제목·배경, AI 요약 텍스트, 페이지 표시 도형 및 토글 손잡이에서 스타일 또는 변수 연결 점검이 필요하다.
- 토글의 52px 너비·20px 손잡이 토큰과 실측 60px·18px의 정합성, 켬 상태, 비활성 탭, 버튼 Pressed 동작, 목표 글꼴 적용 및 접근성은 확인이 필요하다.
- 이 판은 컴포넌트 섹션의 속성·변수·스타일을 기준으로 작성했다. 기존 화면 규칙과 실측값이 겹치는 경우 해당 컴포넌트에 이 판의 규격을 우선 적용한다.
- [Figma · TREND DIG / Components v1.2](https://www.figma.com/design/BCWGzE5oIYdxzJ4wnX9dRb/?node-id=454-63)
- [Figma 05 · 선택한 사건](https://www.figma.com/design/BCWGzE5oIYdxzJ4wnX9dRb/?node-id=126-432)
- [Figma 06-1 · 사건 전체 흐름](https://www.figma.com/design/BCWGzE5oIYdxzJ4wnX9dRb/?node-id=342-257)
