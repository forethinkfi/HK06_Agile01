# TREND DIG — Design System v1.2

2026.12.16 · Editorial Highlight · Atomic Design System

## 00. Design Concept

- 잡지, 스크랩, 인쇄물의 느낌을 살린 랜딩과 정돈된 세부 화면.
- 콘텐츠는 종이처럼, 인터랙션은 부드럽게.
- 사용자 행동 안내에는 파란 직사각형 마커를 사용한다.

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
| action/default | #292D32 | 주요 CTA |
| action/pressed | #45494E | 터치 순간 (제안) |
| action/secondary | #FFFFFF | 보조 버튼 |
| action/disabled | #DDDEDC | 비활성 |
| action/link | #3155D9 | 링크 |
| action/selected | #292D32 | 선택 칩 (공통 토큰화 제안) |
| action/guide | #3155D9 | 행동 안내 마커 |
| action/guide/text | #292D32 | 행동 안내 문구 |
| highlight/default | #FFD84D | 핵심 정보 강조 |
| highlight/soft | #FFF3C4 | 강조 배경 |
| highlight/text | #292D32 | 강조 텍스트 |
| sentiment/positive/default | #21792C | 긍정 의견 |
| sentiment/positive/soft | #EBF6EB | 긍정 배경 |
| sentiment/negative/default | #A73D3A | 부정 의견 |
| sentiment/negative/soft | #FFEEEC | 부정 배경 |

Primitive green/default, green/soft, red/default, red/soft는 각각 위 sentiment의 대응 색상을 사용한다. Hover 미사용. Pressed는 밝아지는 방식. 긍부정과 사실·분석·전망 및 시스템 상태는 혼용하지 않는다.

### Typography

제목 및 Display: Gmarket Sans. 본문 및 UI: Pretendard. 현재 Figma 연결 환경에서는 Noto Sans KR 임시 적용.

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
| md | 8 | 버튼, 검색창, 일반 패널 |
| lg | 12 | 기능성 패널 |
| xl | 16 | 모달, 바텀시트 |
| full | 999 | 원형 요소, 토글 |

### Column System

6 columns, Stretch, margin 20px, gutter 12px. 별도 픽셀 그리드 없음. 기존 기준 390 × 844px (콘텐츠 350px, 칼럼 48.33px). 신규 iPhone 16 화면 393 × 852px (콘텐츠 353px, 칼럼 약 48.83px).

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
| toggle/width | 52 |
| toggle/height | 28 |
| navigation/top | 56 |
| navigation/bottom | 64 |
| touch/min | 48 × 48 |

주요 CTA는 콘텐츠 전체 너비, 높이 52px, 하단 여백 24px. 기사 카드 높이는 콘텐츠에 맞춘다. 기존 산업 선택 칩 100 × 46px는 화면별 예시이며 너비를 고정하지 않는다.

### Spacing

| Token | px |
|---|---:|
| xs | 4 |
| sm | 8 |
| md | 12 |
| lg | 16 |
| 20 | 20 |
| xl | 24 |
| 2xl | 32 |
| 3xl | 48 |

일반 콘텐츠 간격 12px, 기사 상세 섹션 20px, 카드 내부 16px, 제목과 출처 및 CTA 보조 문구 간격 8px. 화면별 조정 가능.

### Border

0 / 1 / 2 / 4px. 기본 색 #CCCCCC. 버튼·칩·기사 카드·일반 패널은 기본 Stroke 없음. 검색창과 알림 설정 행에는 사용 가능. Border style은 미정.

### Iconography

Lucide Icons, Outline, 16 / 20 / 24 / 32px. Primary #292D32, Accent #3155D9. 공통 Stroke Width 및 Fill 규격은 미정.

### Shadow

shadow/default: Drop Shadow, X 0, Y 2, Blur 8, Spread 0, #3155D9 at 5%.

`box-shadow: 0px 2px 8px 0px rgba(49, 85, 217, 0.05);`

버튼, 입력창, 패널 및 기사에 제한적으로 적용한다.

## 02. Action Guide (v1.2 추가)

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

사용자가 행동해야 하는 영역의 시작점에만 배치한다. 일반 제목, 날짜, 정보 전달 문구 또는 장식에는 사용하지 않는다.

- 사용: 관심 산업을 골라주세요 / 보고 싶은 흐름을 선택해주세요 / 확인하고 싶은 사건을 선택해주세요 / 받고 싶은 알림을 설정해주세요.
- 미사용: 반도체 산업 / 2026년 1월 / HBM 공급 확대 발표 / 관련 기사 3건.

06-1 및 06-2 화면 탭 위에 '보고 싶은 흐름을 선택해주세요'를 적용하고 기존 날짜 옆 노란 마커는 제거했다.

## 03. Atomic Design Architecture

| Level | Elements |
|---|---|
| Foundations | Color, Typography, Radius, Layout, Size, Spacing, Border, Iconography, Shadow |
| Atoms | Text, Action Marker, Button, Icon, Input, Chip, Badge, Checkbox, Toggle, Image, Divider |
| Molecules | Action Guide, Search Bar, Industry Chip, Notification Item, Article Card, Source Information, Pagination Indicator |
| Organisms | Login Form, Industry Selection Panel, Event Selection, View Tabs, Notification Settings, Industry Timeline, AI Summary, Article List, CTA Area |
| Templates | Login, Interest Setup, Industry Timeline, Event Selection, Selected Events, Issue Detail |
| Pages | 실제 콘텐츠 적용 화면 |

Primitive → Semantic → Component Token (필요시) → Atoms → Molecules → Organisms → Templates → Pages.

분류는 문서상의 구축 방향이며 실제 Figma 변수·컴포넌트·스타일 신규 생성은 하지 않았다.

## 04. 변경 및 검증

- v1.1: 차콜 CTA, 화이트 패널, 46px 칩, 20px spacing, #CCCCCC border, 코발트 5% shadow, 실제 화면 기반 타이포그래피.
- v1.2: Action Guide 토큰 및 사용 규칙 추가, iPhone 16 화면 규격 병기.
- Pressed 색상과 선택 배경의 공통 토큰화는 제안 상태.
- Figma 지정 폰트 교체, 접근성 및 실제 프로토타입 동작 검증은 별도 필요.
- [Figma 영빈 섹션](https://www.figma.com/design/BCWGzE5oIYdxzJ4wnX9dRb/1%ED%8C%80-4N--agile-?node-id=318-2825)
