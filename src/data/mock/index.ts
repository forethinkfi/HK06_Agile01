/**
 * Figma 프로토타입(섹션 23:17)에서 옮긴 목업 데이터.
 * Supabase 키가 없을 때와, 팀의 사건·기사 데이터를 받기 전에 쓴다.
 *
 * - 원문 주소는 Figma에 없어 모두 null 이다. 1년치 기사 데이터와 매핑하면 채워진다.
 * - "n월 기사만 보기"(②) 화면에 나오지 않은 기사의 라벨과, 요약 문장(claims)의 라벨은 내용을 보고 임시로 분류했다.
 * - 이 파일은 런타임 import 가 없어야 한다 (scripts/seed-supabase.ts 가 node 로 직접 읽는다).
 */
import type { Article, Highlight, Industry, IssueEvent } from "../../types/domain.ts";

export const BASIS_DATE = "2026-12-16";

export const industries: Industry[] = [
  { id: "semiconductor", name: "반도체", hasFlow: true },
  { id: "auto", name: "모빌리티", hasFlow: false },
  { id: "power", name: "전력", hasFlow: false },
  { id: "battery", name: "배터리", hasFlow: false },
  { id: "display", name: "디스플레이", hasFlow: false },
  { id: "bio", name: "바이오", hasFlow: false },
];

type A = Omit<Article, "industryId" | "url" | "aiSummary">;

const semi = (a: A): Article => ({ ...a, industryId: "semiconductor", url: null, aiSummary: true });

export const articles: Article[] = [
  // ── 사건 1 · 1월 미국, 첨단 반도체 25% 관세 (A1–A7)
  semi({
    id: "a1", label: "fact", publisher: "CEO스코어데일리", publishedAt: "2025-04-15",
    title: "미 상무부, 반도체·부품·파생 제품 대한 조사 돌입",
    fact: "미 상무부가 무역확장법 232조에 따라 반도체·장비·파생 제품 수입이 안보에 미치는 영향을 조사하기 시작했다.",
    context: "앞서 전 세계에 기본 관세 10%를 매긴 데 이어, 반도체는 품목별 관세로 따로 다루겠다는 방침이다.",
    impact: "삼성전자·SK하이닉스와 부품 업체가 직간접 타격을 받고, 납품 단가 인하 압박이 커질 수 있다.",
  }),
  semi({
    id: "a2", label: "analysis", publisher: "디지털데일리", publishedAt: "2025-04-15",
    title: "태풍 앞 촛불된 반도체·부품…장기화·불확실한 美 관세에 우려 확대",
    fact: "미국이 232조를 근거로 반도체·반도체 장비 등에 대한 조사에 착수했다.",
    context: "완제품뿐 아니라 공급망 전반을 겨냥한 조치로 읽혀 국내 업계의 우려가 커졌다.",
    impact: "국내 부품사와 중소 협력사까지 영향권에 들고, 미국 공장 투자 확대 부담도 거론된다.",
  }),
  semi({
    id: "a3", label: "fact", publisher: "뉴시스", publishedAt: "2026-01-15",
    title: "트럼프 \"美 기여없는 반도체 25% 관세\"…삼성·SK 영향은",
    fact: "트럼프 대통령이 미국에 기여하지 않는 반도체와 파생제품에 25% 관세를 매기기로 했고, 15일부터 적용됐다.",
    context: "삼성·SK하이닉스가 미국에 공급하는 HBM·서버 D램은 대부분 미국 AI 데이터센터용이라 예외에 해당한다.",
    impact: "90일 안에 현황 보고를 지시해, 관세율 인상이나 대상 품목 확대 가능성이 남아 있다.",
  }),
  semi({
    id: "a4", label: "analysis", publisher: "뉴시스", publishedAt: "2026-01-16",
    title: "美 첨단 반도체 관세 부과…전문가 \"영향 제한적이지만 간접 여파 우려\"",
    fact: "1단계로 엔비디아 H200 등 첨단 컴퓨팅 칩에 25% 관세가 매겨졌다.",
    context: "대만에서 만들어 미국을 거쳐 중국으로 재수출되는 H200을 겨냥한 조치로 해석된다.",
    impact: "한국 제품은 대상이 아니지만, 엔비디아가 가격 인하를 요구하면 HBM 납품에 간접 영향이 있을 수 있다.",
  }),
  semi({
    id: "a5", label: "fact", publisher: "헤럴드경제", publishedAt: "2026-01-14",
    title: "미국 \"재수출 반도체에 25% 관세\"…여한구 귀국 연기하며 영향 점검",
    fact: "미국에 수입된 뒤 제3국으로 재수출되는 AI 반도체에 25% 관세를 매기는 포고문에 서명했다.",
    context: "상무부가 지난해 12월 반도체 수입이 국가 안보를 해칠 수 있다고 보고한 데 따른 조치다.",
    impact: "백악관이 반도체 전반에 더 넓은 관세를 매길 수 있다고 밝혀, 정부가 영향 분석에 나섰다.",
  }),
  semi({
    id: "a6", label: "forecast", publisher: "이투데이", publishedAt: "2026-01-15",
    title: "美 반도체 관세 폭탄⋯정부 \"1단계 조치 영향 제한적⋯2단계 총력 대응\"",
    fact: "15일부터 엔비디아 H200 등 첨단 칩에 25% 관세가 적용됐다.",
    context: "미국은 교역국과 협상한 뒤 반도체 전반에 2단계 관세를 매길 계획이지만, 세부 내용은 정해지지 않았다.",
    impact: "1단계는 예외가 많아 영향이 제한적이지만, 2단계 불확실성에 정부와 업계가 함께 대응하기로 했다.",
  }),
  semi({
    id: "a7", label: "analysis", publisher: "뉴시스", publishedAt: "2026-02-23",
    title: "트럼프 관세 리스크 재점화…韓 반도체 업체, 불똥 튈라 '촉각'",
    fact: "미 대법원이 상호관세가 권한을 넘었다고 판결하자, 행정부는 무역법 122조로 15% 관세를 새로 도입했다.",
    context: "반도체는 상호관세 면제 품목이었지만, 관세 체계를 다시 짜는 과정에서 협상 카드가 될 수 있다는 관측이 나온다.",
    impact: "직접 타격은 제한적이지만 불확실성이 커져 투자 위축이 우려되고, 정부는 예외 인정을 위한 통상 외교에 나섰다.",
  }),

  // ── 사건 2·5 · HBM (B1–B10)
  semi({
    id: "b1", label: "fact", publisher: "디지털데일리", publishedAt: "2025-05-30",
    title: "삼성전자, HBM3E 12H 핵심 관문 통과 '추격'…SK하이닉스, HBM4 양산 맞불",
    fact: "삼성 12단 HBM3E가 엔비디아 테스트의 핵심 관문을 사실상 통과했고, SK하이닉스는 HBM4 양산을 준비 중이다.",
    context: "SK하이닉스는 이미 HBM3E 12단을 양산하며 엔비디아 공급을 이끌고 있었다.",
    impact: "SK하이닉스가 50% 넘는 점유율로 선두를 지킬 전망이고, 삼성·마이크론은 수율이 관건으로 꼽힌다.",
  }),
  semi({
    id: "b2", label: "analysis", publisher: "뉴시스", publishedAt: "2025-09-25",
    title: "\"삼성의 귀환\"…HBM '3강 체제' 본격 개막",
    fact: "SK하이닉스는 HBM4 양산 준비를 마쳤고, 삼성은 엔비디아에 HBM3E 12단을 납품하는 것으로 알려졌다.",
    context: "2025년 2분기 HBM 점유율은 SK하이닉스 62%, 마이크론 21%, 삼성 17%였다.",
    impact: "삼성 점유율이 내년 30%를 넘으면 3강 체제가 열리며, 승부는 엔비디아 품질 검증에 달렸다.",
  }),
  semi({
    id: "b3", label: "analysis", publisher: "디지털데일리", publishedAt: "2026-01-14",
    title: "엔비디아향 HBM4 승자는…삼성·SK하이닉스 격돌",
    fact: "엔비디아 차세대 GPU '루빈'용 HBM4를 두고 삼성과 SK하이닉스가 막바지 테스트를 받고 있다.",
    context: "엔비디아가 표준보다 높은 속도를 요구했고, 삼성은 새 공정으로 성능 격차를 줄였다.",
    impact: "두 회사의 HBM4 경쟁이 더 치열해지고, 마이크론도 생산을 늘리며 가세할 전망이다.",
  }),
  semi({
    id: "b4", label: "fact", publisher: "머니투데이", publishedAt: "2026-02-12",
    title: "삼성전자, 엔비디아에 '세계 최초' HBM4 양산 출하 개시",
    fact: "삼성전자가 세계 최초로 HBM4를 엔비디아에 양산 출하했다.",
    context: "HBM 시장에서 SK하이닉스에 밀려 있던 삼성이 HBM4로 선두 탈환을 노린다.",
    impact: "삼성은 올해 HBM 매출이 3배 넘게 늘 것으로 보고, 하반기 HBM4E 샘플을 낼 계획이다.",
  }),
  semi({
    id: "b5", label: "fact", publisher: "서울신문", publishedAt: "2026-02-13",
    title: "세계 최초·최고 성능… 삼성전자 HBM4 출하",
    fact: "삼성 HBM4는 최대 13Gbps로 HBM3E보다 22% 빠르다.",
    context: "데이터 입출력 통로를 두 배로 늘려 AI GPU의 메모리 병목을 줄이는 기술이다.",
    impact: "엔비디아 '베라 루빈'에 탑재될 전망이며, SK하이닉스·마이크론과의 수주 경쟁이 치열해진다.",
  }),
  semi({
    id: "b6", label: "analysis", publisher: "뉴시스", publishedAt: "2026-02-18",
    title: "엔비디아 뚫은 삼성전자…빅테크 공략 속도낸다[HBM4 시대①]",
    fact: "삼성전자가 12일 HBM4 양산 출하를 시작했다.",
    context: "빅테크의 자체 AI 칩 개발로 HBM 수요가 커지는 가운데, 지난해 말 고객사 샘플 인증을 거쳤다.",
    impact: "엔비디아 차세대 가속기 탑재 가능성이 커져, SK하이닉스 등과의 점유율 경쟁이 더 치열해질 전망이다.",
  }),
  semi({
    id: "b7", label: "forecast", publisher: "MTN", publishedAt: "2026-07-29",
    title: "SK하이닉스 \"HBM4E 2027년 양산…HBM4는 성숙 단계\"",
    fact: "SK하이닉스가 HBM4E 샘플을 공급했고, 2027년 양산을 목표로 한다고 밝혔다.",
    context: "HBM4 수율은 HBM3E 수준에 가까워졌고, HBM4E 시장은 2027년 하반기에 본격 열릴 전망이다.",
    impact: "2027년 공급 물량과 가격을 주요 고객과 협의 중이며, 하반기 실적 개선이 기대된다.",
  }),
  semi({
    id: "b8", label: "analysis", publisher: "머니투데이", publishedAt: "2026-07-02",
    title: "'HBM4' 시장 커지고 가격 오른다…삼성·SK·마이크론 '점유율 전쟁'",
    fact: "1분기 HBM 매출 점유율은 SK하이닉스 58%, 삼성전자·마이크론 각 21%였다.",
    context: "시장이 HBM3E에서 HBM4 중심으로 바뀌고 있다.",
    impact: "하반기 HBM4 출하가 점유율의 분수령이 되고, 공급 부족으로 내년 가격도 오를 전망이다.",
  }),
  semi({
    id: "b9", label: "forecast", publisher: "Sammy Fans", publishedAt: "2026-10-30",
    title: "Samsung sets eyes on HBM4E mass production by early 2027",
    fact: "삼성전자는 2027년 상반기 HBM4E 양산을 목표로 하며, 고객 초기 평가가 긍정적이라고 밝혔다.",
    context: "3분기 HBM4 매출은 전 분기보다 3배 넘게 늘었고, 2027년 HBM 물량은 이미 확정됐다.",
    impact: "SK하이닉스와의 격차를 줄일 수 있지만, 수율 유지와 생산능력 확대가 과제로 남았다.",
  }),
  semi({
    id: "b10", label: "fact", publisher: "파이낸셜뉴스", publishedAt: "2026-07-30",
    title: "삼성전자·SK하이닉스·마이크론, HBM4 양산 속도전…승부처는 '수율·공급력'",
    fact: "SK하이닉스가 HBM4 양산 공급을 시작해, 3사가 모두 HBM4를 공급하게 됐다.",
    context: "HBM4 경쟁이 개발·고객 인증 단계를 지나 본격 양산 단계로 넘어왔다.",
    impact: "승부의 핵심이 수율과 공급 능력으로 옮겨가, 하반기 각사의 실제 공급량이 드러날 전망이다.",
  }),

  // ── 사건 3·4 · D램 가격 (C1–C10)
  semi({
    id: "c1", label: "fact", publisher: "헤럴드경제", publishedAt: "2025-11-28",
    title: "D램 가격 한달 만에 15.7%↑…8개월 연속 상승세",
    fact: "11월 PC용 DDR4 고정거래가격이 15.7% 오른 8.1달러로, 7년여 만에 8달러를 넘었다.",
    context: "AI 열풍으로 메모리 업체들이 구형 DDR4 생산을 줄인 것이 원인으로 꼽힌다.",
    impact: "트렌드포스는 4분기 고정거래가가 38~43% 오를 것으로 내다봤다.",
  }),
  semi({
    id: "c2", label: "fact", publisher: "머니투데이", publishedAt: "2025-12-02",
    title: "\"없어서 못 판다\" D램 가격 폭등...주도권 잡은 삼전·하닉",
    fact: "PC용 DDR5 16Gb 가격이 한 달 새 2.2배 올라 10개월 연속 상승했다.",
    context: "AI·데이터센터 수요가 공급을 넘어섰고, 증설 효과는 2027년 하반기 이후에야 나올 전망이다.",
    impact: "PC·스마트폰·가전 가격도 오르는 '칩플레이션' 조짐이 보인다.",
  }),
  semi({
    id: "c3", label: "forecast", publisher: "머니투데이", publishedAt: "2026-01-01",
    title: "AI가 바꾼 '메모리 슈퍼사이클'…\"가격 고점 더 오래 간다\"",
    fact: "12월 PC용 DDR5 계약가격이 6.7%, DDR4는 16.7% 올랐다.",
    context: "제조사들이 HBM 생산을 늘리며 범용 D램 공급이 줄었고, 부족은 2027년까지 이어질 전망이다.",
    impact: "가격 고점이 오래 갈 수 있지만, 수요 둔화와 가격 변동성은 위험 요인으로 꼽힌다.",
  }),
  semi({
    id: "c4", label: "analysis", publisher: "한국경제", publishedAt: "2026-03-02",
    title: "스마트폰부터 PC까지…메모리플레이션 확산",
    fact: "PC용 범용 D램이 1년 새 약 7배 오르면서 스마트폰·PC 가격도 오르고 있다.",
    context: "AI 데이터센터가 메모리·CPU·기판을 빨아들이며 소비자 기기까지 부품난이 번졌다.",
    impact: "중소 IT 업체 도산 우려가 나오고, 1분기 노트북 출하가 14.8% 줄 것으로 전망된다.",
  }),
  semi({
    id: "c5", label: "fact", publisher: "머니투데이", publishedAt: "2026-03-12",
    title: "메모리, 3개월 새 3배 올랐다…후방 산업도 '칩플레이션' 우려",
    fact: "1분기 PC용 DDR4 가격은 전 분기보다 130% 넘게, 스마트폰용 LPDDR5X는 180% 넘게 올랐다.",
    context: "메모리 업체들이 AI 서버용 생산에 집중하면서 범용 D램이 부족해졌다.",
    impact: "원가 부담이 커진 중소 스마트폰·PC 업체는 시장 철수까지 검토하고 있다.",
  }),
  semi({
    id: "c6", label: "fact", publisher: "머니투데이", publishedAt: "2026-03-31",
    title: "'너무 올랐나' D램 현물가 한달 새 5%↓…메모리 업황은 견조",
    fact: "PC용 DDR5 현물가격이 한 달 새 5.2% 떨어지며 하락으로 돌아섰다.",
    context: "가격 부담으로 유통 거래가 줄고, PC·스마트폰 수요도 둔화됐다.",
    impact: "제조사 실적에 주는 영향은 작고, 2분기 계약가격은 40~45% 더 오를 전망이다.",
  }),
  semi({
    id: "c7", label: "fact", publisher: "뉴시스", publishedAt: "2026-04-01",
    title: "D램 가격 11개월 만 상승랠리 '스톱'…'정점' 우려 속 향배 주목",
    fact: "3월 PC용 D램 고정거래가가 13달러로 전월과 같아, 11개월간의 상승세가 멈췄다.",
    context: "높은 가격에 기기 업체가 구매를 미뤄 정점 신호라는 시각과, AI 투자가 받친다는 반론이 맞선다.",
    impact: "증권가는 일시적 조정으로 보고, 4분기까지 계약가격 상승을 전망한다.",
  }),
  semi({
    id: "c8", label: "forecast", publisher: "MTN", publishedAt: "2026-04-03",
    title: "'메모리 상승랠리' 끝난줄 알았더니…2분기에 또 폭등한다고?",
    fact: "2분기 PC용 DDR4 계약가격이 약 45% 오른 19달러가 될 전망이다.",
    context: "3월 가격이 멈추며 하강 우려가 나왔지만, AI 데이터센터 수요가 상승을 받치고 있다.",
    impact: "삼성전자가 추가 인상 견적을 냈고, 내년 장기공급계약 조건도 강화될 전망이다.",
  }),
  semi({
    id: "c9", label: "forecast", publisher: "뉴시스", publishedAt: "2026-07-09",
    title: "\"올 3Q 서버 D램값 13~18% 상승\"",
    fact: "3분기 서버 D램 계약가격이 13~18% 오를 전망으로, 2분기(53~58%)보다 오름폭이 줄었다.",
    context: "빅테크와 3~5년 단위 장기공급계약이 늘면서 가격 변동성이 낮아졌다.",
    impact: "2027년 하반기까지 가격은 오르되 속도는 느려지고, 메모리사 수익성은 안정될 전망이다.",
  }),
  semi({
    id: "c10", label: "fact", publisher: "CEO스코어데일리", publishedAt: "2026-07-02",
    title: "D램·낸드 가격 연일 오름세…메모리 공급 부족 심화 탓",
    fact: "6월 범용 D램 고정거래가가 21달러로 한 달 새 5% 올랐다.",
    context: "업체들이 HBM 생산을 늘리면서 범용 D램 공급이 줄어 가격이 뛰었다.",
    impact: "삼성전자·SK하이닉스의 2분기 영업이익이 역대 최대 수준을 기록할 전망이다.",
  }),

  // ── 사건 6 · 11월 미국 수출통제 강화 (D1–D5)
  semi({
    id: "d1", label: "fact", publisher: "SBS Biz", publishedAt: "2025-09-03",
    title: "美, TSMC도 中공장 반도체 장비 수입 규제…삼성·SK 영향은?",
    fact: "미국이 TSMC 난징 공장의 VEU(검증된 최종 사용자) 지위를 철회해, 미국 장비를 들일 때마다 허가가 필요해졌다.",
    context: "삼성전자·SK하이닉스의 중국 공장도 VEU 지위가 철회됐다.",
    impact: "중국 생산 비중이 큰 삼성·SK하이닉스가 TSMC보다 더 큰 영향을 받을 전망이다.",
  }),
  semi({
    id: "d2", label: "fact", publisher: "파이낸스스코프", publishedAt: "2026-11-20",
    title: "삼성전자·TSMC, 중국 고객사에 첨단 칩 공급 중단…미국 수출통제 직격탄",
    fact: "미 상무부의 수출통제 강화 뒤, 삼성전자와 TSMC가 중국 고객사에 일부 첨단 칩 출하를 보류했다.",
    context: "중국 기업들이 패키징 업체를 거쳐 칩을 구하던 우회로가 막혔다.",
    impact: "중국 AI 기업의 칩 확보가 어려워지고, 샤오미·오포·비보의 스마트폰 칩 생산도 차질이 우려된다.",
  }),
  semi({
    id: "d3", label: "fact", publisher: "East Asia Brief", publishedAt: "2026-11-19",
    title: "TSMC and Samsung freeze sub-16nm chip shipments to Chinese clients",
    fact: "TSMC와 삼성이 11월 19일부터 중국 고객사에 16나노 미만 칩 출하를 멈췄다.",
    context: "중국은 TSMC 매출의 11%, 삼성 외부 파운드리 주문의 약 12%를 차지한다.",
    impact: "중국 기업은 허가 지연과 설계 변경 부담을 지고, AI·모바일 칩 납기가 길어질 수 있다.",
  }),
  semi({
    id: "d4", label: "analysis", publisher: "TrendForce", publishedAt: "2026-11-20",
    title: "TSMC, Samsung Reportedly Pause China Consumer Chip Shipments under New U.S. Rules",
    fact: "TSMC와 삼성이 새 미국 규제에 따라 중국 고객 일부 칩 출하를 보류했다.",
    context: "AI가 아닌 칩에 대한 기존 면제도 사라져, 허가 없이는 주문을 받을 수 없게 됐다.",
    impact: "스마트폰 칩 등 소비자용 칩의 생산 일정에 차질이 생길 수 있다.",
  }),
  semi({
    id: "d5", label: "forecast", publisher: "Crypto Briefing", publishedAt: "2026-12-09",
    title: "TrendForce says US export controls are expected to push advanced chip orders to Chinese foundries",
    fact: "TSMC·삼성 파운드리가 중국 설계사에 대한 16/14나노 이하 웨이퍼 출하를 멈췄다.",
    context: "트렌드포스는 주문이 SMIC·화홍 같은 중국 파운드리로 옮겨갈 것으로 봤다.",
    impact: "다만 장비·HBM 부족이 중국 생산 확대를 막을 수 있고, 차량·통신 칩 납기 지연도 우려된다.",
  }),

  // ── 03-0 전체 산업 홈의 "산업별 최근 주요 뉴스" (요약·라벨 없음)
  ...(
    [
      ["n-auto-1", "auto", "연합뉴스", "2026-12-08", "내년 자동차 수출·생산 감소 전망…해외 생산 확대 영향"],
      ["n-auto-2", "auto", "지디넷코리아", "2026-12-03", "내수 10만대 '뚝'...현대차, 제조 혁신으로 돌파구 찾는다"],
      ["n-battery-1", "battery", "CEO스코어데일리", "2026-12-10", "[2027 전망] ③ LG·삼성·SK, 전기차·ESS 동반 성장… “K-배터리, 제2 도약 ‘시험대’”"],
      ["n-battery-2", "battery", "머니투데이", "2026-12-07", "EV 수요 바짝 추격한 ESS…K배터리 '플랜A'로 부상"],
      ["n-display-1", "display", "CEO스코어데일리", "2026-11-11", "스마트폰 OLED 패널 출하 감소·매출 5% 이상 하락 전망"],
      ["n-display-2", "display", "뉴시스", "2026-08-03", "삼성·LG디스플레이, 고부가 OLED 투자 가속…\"중대형 시장 확대 대비\""],
      ["n-bio-1", "bio", "비즈워치", "2026-11-20", "반도체 업계처럼…바이오 판도 '순수 CDMO'가 바꿨다"],
      ["n-bio-2", "bio", "머니투데이", "2026-01-04", "'K바이오 투톱' 삼성바이오·셀트리온, 새해 CDMO 중심 2막 포문"],
      ["n-power-1", "power", "아이뉴스24", "2026-09-08", "AI 데이터센터가 바꾼 수주 지도…변압기 이어 '배전기기' 뜬다"],
    ] as const
  ).map(
    ([id, industryId, publisher, publishedAt, title]): Article => ({
      id, industryId, publisher, publishedAt, title,
      url: null, label: null, fact: null, context: null, impact: null, aiSummary: false,
    }),
  ),
];

/** 산업별 최근 주요 뉴스로 보여줄 반도체 기사 (03-0 화면) */
export const recentNewsIds: Record<string, string[]> = {
  semiconductor: ["d2", "b10"],
  auto: ["n-auto-1", "n-auto-2"],
  battery: ["n-battery-1", "n-battery-2"],
  display: ["n-display-1", "n-display-2"],
  bio: ["n-bio-1", "n-bio-2"],
  power: ["n-power-1"],
};

const link = (articleId: string, isDirect = false) => ({ articleId, isDirect, relevanceNote: null });

const ai = true;

export const events: IssueEvent[] = [
  {
    id: "e2601", industryId: "semiconductor", displayOrder: 1, status: "published", correctionNote: null,
    title: "미국, 첨단 반도체 25% 관세",
    description: "미국이 재수출되는 첨단 AI 칩에 25% 관세를 매겼어요.",
    occurredAt: "2026-01-15", datePrecision: "day", reportedAt: "2026-01-14", basisDate: BASIS_DATE,
    articles: [link("a1"), link("a2"), link("a3", true), link("a4"), link("a5", true), link("a6"), link("a7")],
    claims: [
      { section: "change", label: "fact", aiSummary: ai, reviewed: true, sourceArticleIds: ["a3", "a4"],
        text: "2026년 1월 15일부터 미국이 엔비디아 H200 같은 첨단 AI 칩에 25% 관세를 매겼어요." },
      { section: "background", label: "analysis", aiSummary: ai, reviewed: true, sourceArticleIds: ["a1", "a5"],
        text: "2025년 4월 시작한 232조 조사에서 반도체 수입이 안보를 해칠 수 있다고 봤고, 중국으로의 재수출을 막으려는 목적이에요." },
      { section: "outlook", label: "forecast", aiSummary: ai, reviewed: true, sourceArticleIds: ["a6", "a7"],
        text: "미국 데이터센터용 HBM은 예외라 직접 영향은 작지만, 반도체 전반을 겨냥한 2단계 관세 범위는 아직 정해지지 않았어요." },
    ],
    timeline: [
      { kind: "start", period: "2025-04", text: "미국, 반도체 232조 조사 시작", articleIds: ["a1", "a2"] },
      { kind: "selected", period: "2026-01", text: "첨단 칩 25% 관세 부과", articleIds: ["a3", "a4", "a5"] },
      { kind: "change", period: "2026-01", text: "정부, 2단계 관세 총력 대응", articleIds: ["a6"] },
      { kind: "now", period: "2026-02", text: "대법원 판결 뒤 관세 체계 흔들림", articleIds: ["a7"] },
    ],
    outlook: "반도체 전반으로 2단계 관세가 확대될 수 있어요.",
    monthSummary: "1월에 1단계 관세가 시행됐어요. 미국 데이터센터용 HBM·서버 D램은 예외라 직접 영향은 작지만, 정부와 업계는 2단계 관세에 대비해 함께 대응하기로 했어요.",
    monthStatus: "1단계 시행 · 2단계 범위 미정",
    relatedGroups: [
      { title: "미국의 관세 조사", description: "232조로 반도체 수입이 안보에 미치는 영향을 조사했어요.", articleIds: ["a1", "a2"] },
      { title: "1단계 관세 시행", description: "재수출되는 첨단 AI 칩에 25% 관세가 붙었어요.", articleIds: ["a3", "a4", "a5"] },
      { title: "2단계와 불확실성", description: "2단계 범위가 정해지지 않았고, 대법원 판결로 관세 체계가 흔들려요.", articleIds: ["a6", "a7"] },
    ],
  },
  {
    id: "e2602", industryId: "semiconductor", displayOrder: 1, status: "published", correctionNote: null,
    title: "삼성전자, HBM4 세계 첫 양산 출하",
    description: "엔비디아에 차세대 고대역폭 메모리 HBM4 공급 시작",
    occurredAt: "2026-02-12", datePrecision: "day", reportedAt: "2026-02-12", basisDate: BASIS_DATE,
    articles: [link("b1"), link("b2"), link("b3"), link("b4", true), link("b5", true), link("b6"), link("b7"), link("b8"), link("b9")],
    claims: [
      { section: "change", label: "fact", aiSummary: ai, reviewed: true, sourceArticleIds: ["b4", "b5"],
        text: "삼성전자가 2026년 2월 12일 세계 처음으로 HBM4를 엔비디아에 양산 출하했어요. HBM3E보다 22% 빨라요." },
      { section: "background", label: "fact", aiSummary: ai, reviewed: true, sourceArticleIds: ["b1", "b2"],
        text: "2025년 2분기 HBM 점유율은 SK하이닉스 62%, 삼성 17%였고, 삼성은 HBM3E 12단 검증을 넘으며 추격해 왔어요." },
      { section: "outlook", label: "forecast", aiSummary: ai, reviewed: true, sourceArticleIds: ["b7", "b9"],
        text: "다음 승부는 HBM4E예요. SK하이닉스는 2027년, 삼성은 2027년 상반기 양산을 목표로 해요." },
    ],
    timeline: [
      { kind: "start", period: "2025-05", text: "삼성 HBM3E 12단, 엔비디아 관문 통과", articleIds: ["b1", "b2"] },
      { kind: "selected", period: "2026-02", text: "삼성, HBM4 세계 첫 양산 출하", articleIds: ["b4", "b5", "b6"] },
      { kind: "change", period: "2026-07", text: "삼성·SK·마이크론 점유율 전쟁", articleIds: ["b8"] },
      { kind: "now", period: "2026-10", text: "삼성 HBM4 매출 3배↑, HBM4E 준비", articleIds: ["b9"] },
    ],
    outlook: "2027년 HBM4E 양산 경쟁으로 이어질 거예요.",
    monthSummary: "2월에 삼성이 HBM4를 처음 양산 출하했어요. 엔비디아 차세대 GPU 베라 루빈 탑재가 예상되면서 SK하이닉스·마이크론과의 수주 경쟁이 더 뜨거워졌어요.",
    monthStatus: "엔비디아 루빈 탑재 전망 · SK·마이크론 추격",
    relatedGroups: [
      { title: "삼성의 추격", description: "HBM3E 검증을 넘고 HBM4 테스트에 들어갔어요.", articleIds: ["b1", "b2", "b3"] },
      { title: "HBM4 첫 양산 출하", description: "세계 최초 출하로 성능과 고객을 먼저 잡았어요.", articleIds: ["b4", "b5", "b6"] },
      { title: "3사 경쟁과 HBM4E", description: "점유율 다툼이 HBM4E 경쟁으로 이어져요.", articleIds: ["b8", "b7", "b9"] },
    ],
  },
  {
    id: "e2603", industryId: "semiconductor", displayOrder: 1, status: "published", correctionNote: null,
    title: "D램 값 급등, 메모리플레이션",
    description: "PC용 범용 D램 가격이 1년 새 약 7배로 상승",
    occurredAt: "2026-03-01", datePrecision: "month", reportedAt: "2026-03-02", basisDate: BASIS_DATE,
    articles: [link("c1"), link("c2"), link("c3"), link("c4"), link("c5", true), link("c6", true), link("c7"), link("c8")],
    claims: [
      { section: "change", label: "fact", aiSummary: ai, reviewed: true, sourceArticleIds: ["c4", "c5"],
        text: "1분기 PC용 DDR4 값이 130% 넘게 오르는 등 메모리 값 급등이 스마트폰·PC 가격까지 번졌어요." },
      { section: "background", label: "analysis", aiSummary: ai, reviewed: true, sourceArticleIds: ["c2", "c3"],
        text: "메모리 업체들이 AI 서버용 HBM에 생산을 집중하면서 범용 D램 공급이 줄었어요." },
      { section: "outlook", label: "forecast", aiSummary: ai, reviewed: true, sourceArticleIds: ["c6", "c8"],
        text: "3월 현물가는 5% 내렸지만, 2분기 계약가는 약 45% 더 오를 전망이에요." },
    ],
    timeline: [
      { kind: "start", period: "2025-11", text: "D램 값 한 달 15.7%↑, 상승 본격화", articleIds: ["c1", "c2"] },
      { kind: "selected", period: "2026-03", text: "메모리플레이션, 기기 값까지 확산", articleIds: ["c4", "c5"] },
      { kind: "change", period: "2026-03", text: "D램 현물가 한 달 새 5% 하락", articleIds: ["c6"] },
      { kind: "now", period: "2026-04", text: "상승세 멈춤, 2분기 재상승 전망", articleIds: ["c7", "c8"] },
    ],
    outlook: "AI 수요로 2027년까지 공급 부족이 이어질 수 있어요.",
    monthSummary: "3월에는 메모리 값 급등이 스마트폰·PC 가격으로 번졌어요. 한편 현물가는 한 달 새 5% 내려 과열 신호도 함께 나왔어요.",
    monthStatus: "기기 값 인상 확산 · 현물가 하락 전환",
    relatedGroups: [
      { title: "가격 급등의 시작", description: "AI 수요와 범용 D램 감산으로 값이 오르기 시작했어요.", articleIds: ["c1", "c2", "c3"] },
      { title: "메모리플레이션 확산", description: "부품값 상승이 기기 가격으로 번졌어요.", articleIds: ["c4", "c5"] },
      { title: "숨 고르기와 재상승", description: "잠시 멈췄지만 다시 오를 전망이에요.", articleIds: ["c6", "c7", "c8"] },
    ],
  },
  {
    id: "e2604", industryId: "semiconductor", displayOrder: 1, status: "published", correctionNote: null,
    title: "D램 가격 상승세, 11개월 만에 멈춤",
    description: "3월 PC용 D램 고정거래가가 전월과 같은 13달러",
    occurredAt: "2026-04-01", datePrecision: "day", reportedAt: "2026-04-01", basisDate: BASIS_DATE,
    articles: [link("c4"), link("c5"), link("c7", true), link("c8"), link("c9"), link("c10")],
    claims: [
      { section: "change", label: "fact", aiSummary: ai, reviewed: true, sourceArticleIds: ["c7"],
        text: "3월 PC용 D램 고정거래가가 13달러로 전월과 같아, 11개월 이어진 상승세가 처음 멈췄어요." },
      { section: "background", label: "analysis", aiSummary: ai, reviewed: true, sourceArticleIds: ["c4", "c7"],
        text: "1년 새 몇 배로 뛴 가격에 기기 업체들이 구매를 미루기 시작했어요." },
      { section: "outlook", label: "forecast", aiSummary: ai, reviewed: true, sourceArticleIds: ["c8", "c9"],
        text: "곧 2분기 계약가가 약 45% 오른다는 전망이 나왔고, 3분기 서버 D램도 13~18% 오를 전망이에요." },
    ],
    timeline: [
      { kind: "start", period: "2026-03", text: "메모리플레이션, 기기 값까지 확산", articleIds: ["c4", "c5"] },
      { kind: "selected", period: "2026-04", text: "D램 값 11개월 만에 멈춤", articleIds: ["c7"] },
      { kind: "change", period: "2026-04", text: "2분기 약 45% 재상승 전망", articleIds: ["c8"] },
      { kind: "now", period: "2026-07", text: "다시 오름세, 오름폭은 둔화", articleIds: ["c9", "c10"] },
    ],
    outlook: "장기공급계약이 늘며 가격은 오르되 속도는 느려질 거예요.",
    monthSummary: "4월에 발표된 3월 D램 값이 제자리였어요. 정점 신호라는 우려와 AI 투자가 받친다는 반론이 맞섰고, 곧 2분기 재상승 전망이 나왔어요.",
    monthStatus: "가격 보합 · 정점 논쟁",
    relatedGroups: [
      { title: "상승세의 정점", description: "가파르게 오르던 값이 처음 멈췄어요.", articleIds: ["c4", "c5", "c7"] },
      { title: "다시 오르는 값", description: "AI 데이터센터 수요가 다시 값을 끌어올렸어요.", articleIds: ["c8", "c10"] },
      { title: "느려지는 오름폭", description: "장기공급계약이 늘며 가격 변동성이 줄어요.", articleIds: ["c9"] },
    ],
  },
  {
    id: "e2607", industryId: "semiconductor", displayOrder: 1, status: "published", correctionNote: null,
    title: "HBM4 3사 양산 경쟁",
    description: "SK하이닉스도 HBM4 양산 공급을 시작해 3사가 모두 공급",
    occurredAt: "2026-07-30", datePrecision: "day", reportedAt: "2026-07-30", basisDate: BASIS_DATE,
    articles: [link("b4"), link("b8"), link("b10", true), link("b7"), link("b9")],
    claims: [
      { section: "change", label: "fact", aiSummary: ai, reviewed: true, sourceArticleIds: ["b10"],
        text: "7월 SK하이닉스도 HBM4 양산 공급을 시작해, 삼성·SK하이닉스·마이크론 3사가 모두 HBM4를 공급하게 됐어요." },
      { section: "background", label: "fact", aiSummary: ai, reviewed: true, sourceArticleIds: ["b4", "b8"],
        text: "삼성이 2월 처음 출하했고, 1분기 HBM 점유율은 SK하이닉스 58%, 삼성·마이크론 각 21%였어요." },
      { section: "outlook", label: "forecast", aiSummary: ai, reviewed: true, sourceArticleIds: ["b7", "b9"],
        text: "다음 승부는 HBM4E예요. SK하이닉스는 2027년, 삼성은 2027년 상반기 양산을 목표로 해요." },
    ],
    timeline: [
      { kind: "start", period: "2026-02", text: "삼성, HBM4 첫 양산 출하", articleIds: ["b4"] },
      { kind: "selected", period: "2026-07", text: "3사 HBM4 양산 경쟁", articleIds: ["b10"] },
      { kind: "change", period: "2026-07", text: "SK하이닉스, HBM4E 2027년 양산", articleIds: ["b7"] },
      { kind: "now", period: "2026-10", text: "삼성 HBM4 매출 3배↑", articleIds: ["b9"] },
    ],
    outlook: "수율과 공급량이 점유율을 가를 거예요.",
    monthSummary: "7월에는 SK하이닉스까지 HBM4 공급에 나서 3사 경쟁이 본격화됐어요. 승부처는 개발 속도에서 수율과 공급 능력으로 옮겨갔어요.",
    monthStatus: "3사 모두 HBM4 공급 · HBM4E 예고",
    relatedGroups: [
      { title: "삼성의 선제 출하", description: "삼성이 2월 가장 먼저 HBM4를 출하했어요.", articleIds: ["b4"] },
      { title: "3사 양산 경쟁", description: "3사가 모두 공급하며 점유율 다툼이 시작됐어요.", articleIds: ["b10", "b8"] },
      { title: "HBM4E로 가는 다음 승부", description: "두 회사 모두 2027년 HBM4E 양산을 준비해요.", articleIds: ["b7", "b9"] },
    ],
  },
  {
    id: "e2611", industryId: "semiconductor", displayOrder: 1, status: "published", correctionNote: null,
    title: "미국 수출통제 강화, 중국 출하 중단",
    description: "삼성전자·TSMC, 16나노 이하 칩의 중국 출하 일시 중단",
    occurredAt: "2026-11-19", datePrecision: "day", reportedAt: "2026-11-19", basisDate: BASIS_DATE,
    articles: [link("d1"), link("d2", true), link("d3", true), link("d4"), link("d5")],
    claims: [
      { section: "change", label: "fact", aiSummary: ai, reviewed: true, sourceArticleIds: ["d2", "d3"],
        text: "11월 19일부터 삼성·TSMC가 중국 고객사에 16나노 미만 첨단 칩 출하를 멈췄어요." },
      { section: "background", label: "fact", aiSummary: ai, reviewed: true, sourceArticleIds: ["d1", "d4"],
        text: "미국은 2025년 중국 공장의 VEU 지위를 철회한 데 이어, AI가 아닌 칩의 면제까지 없애며 통제를 넓혔어요." },
      { section: "outlook", label: "forecast", aiSummary: ai, reviewed: true, sourceArticleIds: ["d5"],
        text: "중국 설계사의 주문이 SMIC·화홍 같은 중국 파운드리로 옮겨갈 전망이에요." },
    ],
    timeline: [
      { kind: "start", period: "2025-09", text: "미국, 중국 공장 VEU 지위 철회", articleIds: ["d1"] },
      { kind: "selected", period: "2026-11", text: "삼성·TSMC, 중국 출하 중단", articleIds: ["d2", "d3"] },
      { kind: "change", period: "2026-11", text: "비AI 칩 면제도 사라짐", articleIds: ["d4"] },
      { kind: "now", period: "2026-12", text: "중국 파운드리로 주문 이동 전망", articleIds: ["d5"] },
    ],
    outlook: "중국 생산 비중이 큰 한국 업체의 부담이 커질 수 있어요.",
    monthSummary: "11월 미국 수출통제가 강화되자 삼성과 TSMC가 중국 고객사 출하를 멈췄어요. AI가 아닌 칩도 허가 없이는 주문을 받을 수 없게 됐어요.",
    monthStatus: "출하 보류 · 허가 없이는 주문 불가",
    relatedGroups: [
      { title: "장비 통제의 시작", description: "미국이 중국 공장의 장비 반입을 허가제로 바꿨어요.", articleIds: ["d1"] },
      { title: "첨단 칩 출하 중단", description: "삼성·TSMC가 중국 고객사 출하를 멈췄어요.", articleIds: ["d2", "d3", "d4"] },
      { title: "중국 파운드리로 이동", description: "주문이 중국 업체로 옮겨갈 전망이에요.", articleIds: ["d5"] },
    ],
  },
];

export const highlights: Highlight[] = [
  { eventId: "e2602", date: "26.02", title: "삼성전자, HBM4 세계 첫 양산 출하", summary: "엔비디아에 차세대 고대역폭 메모리 HBM4 공급 시작", aiSummary: true, groupId: null },
  { eventId: "e2603", date: "26.03", title: "D램 값 급등, 메모리플레이션", summary: "PC용 범용 D램 가격이 1년 새 약 7배로 상승", aiSummary: true, groupId: null },
  { eventId: "e2611", date: "26.11", title: "미국 수출통제 강화, 중국 출하 중단", summary: "삼성전자·TSMC, 16나노 이하 칩의 중국 출하 일시 중단", aiSummary: true, groupId: null },
];
