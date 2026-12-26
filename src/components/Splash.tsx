/**
 * 앱을 처음 열 때 나오는 스플래시: 신문 1면이 사선 세 띠로 돌돌 말리며 뜯겨 나가고 로고 스크랩이 드러난다.
 * 로고 스크랩 배치는 Figma "00-3 스플래시"(393×852)를 따른다. 띠마다 겹을 따로 두어 말아 낸다. 움직임은 globals.css 의 .splash-* 규칙.
 *
 * 서버에서 그려 첫 화면부터 보이고, 자바스크립트를 기다리지 않고 재생된다.
 * 한 탭에서는 한 번만 보인다. 주소에 ?splash 를 붙이면 다시 볼 수 있고, 화면을 누르면 건너뛴다.
 */
const SPLASH_SCRIPT = `(function(){var r=document.documentElement;
try{if(sessionStorage.getItem("splash")&&!/[?&]splash\\b/.test(location.search))r.dataset.splash="seen"}catch(e){}
document.addEventListener("click",function(e){if(e.target.closest&&e.target.closest(".splash-enter")){r.dataset.splash="go";try{sessionStorage.setItem("splash","1")}catch(x){}}})})()`;

type Point = readonly [number, number];

/** 손으로 찢은 가장자리: 완만하게 흔들리고 잘게 보풀이 인 선. 서버와 브라우저에서 같은 값이 나온다 */
function ragged(from: Point, to: Point, seed: number): Point[] {
  const steps = 90;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const noise = (((i * 37 + seed * 17) % 23) - 11) / 6;
    const bend = Math.sin(t * 6 + seed) * 5 + Math.sin(t * 19 + seed * 3) * 2;
    const off = i === 0 || i === steps ? 0 : bend + noise;
    return [
      Math.round((from[0] + (to[0] - from[0]) * t) * 10) / 10,
      Math.round((from[1] + (to[1] - from[1]) * t + off) * 10) / 10,
    ] as const;
  });
}

const path = (points: Point[]) => `M${points.map((point) => point.join(" ")).join("L")}`;
const reverse = (points: Point[]) => path([...points].reverse()).slice(1);

/** 화면을 사선으로 3등분하는 두 선 (왼쪽이 높고 오른쪽이 낮다) */
const UPPER = path(ragged([-10, 225], [403, 345], 2));
const LOWER_POINTS = ragged([-10, 505], [403, 625], 5);
const LOWER = path(LOWER_POINTS);
const UPPER_REVERSED = reverse(ragged([-10, 225], [403, 345], 2));

/** 위에서부터. 뜯는 순서는 위 → 아래 → 가운데, 방향은 위·가운데가 왼쪽→오른쪽, 아래가 오른쪽→왼쪽 */
const PIECES = [
  { id: "a", outline: `M-10 -10H403L${UPPER_REVERSED}Z`, edges: [{ line: 1, d: UPPER }] },
  {
    id: "b",
    outline: `${UPPER}L${reverse(LOWER_POINTS)}Z`,
    edges: [
      { line: 1, d: UPPER },
      { line: 2, d: LOWER },
    ],
  },
  { id: "c", outline: `${LOWER}L403 862H-10Z`, edges: [{ line: 2, d: LOWER }] },
];

/** 신문 본문을 흉내 낸 회색 줄 */
function Columns({ y, rows }: { y: number; rows: number }) {
  return (
    <g className="fill-neutral-300">
      {[0, 1, 2].map((column) =>
        Array.from({ length: rows }, (_, row) => (
          <rect key={`${column}-${row}`} x={24 + column * 119} y={y + row * 13} width={row % 5 === 4 ? 64 : 107} height={5} />
        )),
      )}
    </g>
  );
}

/** 찢기 전 신문 1면. 조각마다 같은 면을 자기 모양대로 잘라 쓴다 */
function FrontPage() {
  return (
    <g className="fill-ink">
      <rect x="24" y="72" width="345" height="2" />
      <text x="196.5" y="115" textAnchor="middle" className="t-heading-md" style={{ fontSize: 28 }}>
        오늘도 쌓이는 산업 뉴스
      </text>
      <rect x="24" y="134" width="345" height="1" />
      <text x="196.5" y="155" textAnchor="middle" className="t-label-sm fill-ink-2">
        AI · 모빌리티 · 배터리 · 바이오 · 전력
      </text>
      <rect x="24" y="168" width="345" height="1" />
      <text x="196.5" y="209" textAnchor="middle" className="t-heading-sm">
        기사는 많은데, 흐름은 어디에?
      </text>
      <Columns y={238} rows={11} />
      <rect x="24" y="404" width="345" height="1" />
      <text x="196.5" y="444" textAnchor="middle" className="t-heading-sm">
        무슨 일이 왜 일어났는지
      </text>
      <Columns y={470} rows={11} />
      <rect x="24" y="628" width="226" height="110" className="fill-neutral-300" />
      <g className="fill-neutral-300">
        {Array.from({ length: 8 }, (_, row) => (
          <rect key={row} x="262" y={630 + row * 14} width="107" height="5" />
        ))}
      </g>
      <Columns y={756} rows={5} />
    </g>
  );
}

/** 화면 좌표(393×852)를 그대로 쓰는 겹 */
function Layer({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 393 852" className={`absolute inset-0 h-full w-full overflow-visible ${className}`} aria-hidden="true">
      {children}
    </svg>
  );
}

export function Splash() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: SPLASH_SCRIPT }} />
      <noscript>
        <style>{".splash{display:none}"}</style>
      </noscript>
      <div
        className="splash fixed inset-y-0 left-1/2 z-[100] w-full max-w-[393px] -translate-x-1/2 overflow-hidden bg-paper"
      >
        <div className="splash-stage">
          {/* 로고 스크랩 */}
          <Layer>
            {/* 말린 종이의 둥근 명암 */}
            <defs>
              <linearGradient id="splash-curl-shade" x1="0" x2="1" y1="0" y2="0">
                <stop offset="0" stopColor="#c9c8c4" />
                <stop offset="0.3" stopColor="#ffffff" />
                <stop offset="0.62" stopColor="#ecebe7" />
                <stop offset="0.88" stopColor="#bdbcb7" />
                <stop offset="1" stopColor="#dddcd8" />
              </linearGradient>
            </defs>
            <image href="/wf/torn-top.png" x="0" y="0" width="393" height="131" />
            <image href="/wf/torn-top.png" x="0" y="0" width="393" height="131" transform="rotate(180 196.5 426)" />
            <g transform="translate(24 270) rotate(-2 172.5 148)">
              <path
                className="splash-shadow fill-card"
                d="M0 16 22 9 41 17 66 12 90 22 118 14 139 19 170 8 196 17 221 13 250 23 279 15 302 20 324 11 345 18V278L322 286 301 277 276 283 251 272 226 285 199 279 172 290 147 280 119 286 96 275 70 284 45 278 20 288 0 280Z"
              />
              <g className="fill-ink">
                <rect x="20" y="73" width="305" height="2" />
                <rect x="20" y="79" width="305" height="1" />
                <rect x="20" y="248" width="305" height="1" />
              </g>
              {/* 로고와 'click' 은 한 묶음으로 숨 쉬듯 커졌다 작아진다 (.splash-logo).
                  'click': 로고 왼쪽 위 21px, 앱 기본 글씨체(Noto Sans KR) 굵게·검은색(ink), 위 두 줄 선·로고 그림과 겹치지 않게 왼쪽 아래로 비켜 −18도 기울임 (오너 요청 2026-12-24) */}
              <g className="splash-logo">
                <image href="/splash-logo.webp" x="68" y="84" width="212" height="107" />
                <text
                  x="50"
                  y="117"
                  textAnchor="middle"
                  transform="rotate(-18 50 110)"
                  className="splash-click fill-ink"
                  style={{ fontSize: 21, fontWeight: 700 }}
                >
                  click
                </text>
              </g>
              <rect x="36" y="221" width="273" height="9" className="fill-highlight" />
              <text x="172.5" y="226" textAnchor="middle" className="t-heading-sm fill-ink">
                흩어진 뉴스를 산업의 흐름으로
              </text>
            </g>
            <g className="fill-highlight-soft" opacity="0.85">
              <rect x="14" y="281" width="76" height="22" transform="rotate(-38 52 292)" />
              <rect x="306" y="537" width="76" height="22" transform="rotate(-36 344 548)" />
            </g>
          </Layer>

          {/* 신문 띠: 평평한 부분은 말리는 선을 따라 잘려 나가고, 그 선 위에 말린 종이가 굴러간다 */}
          {PIECES.map((piece) => (
            <div key={piece.id} className={`splash-piece splash-piece-${piece.id}`}>
              <div className={`splash-flat splash-flat-${piece.id}`}>
                <Layer>
                  <defs>
                    <clipPath id={`splash-clip-${piece.id}`}>
                      <path d={piece.outline} />
                    </clipPath>
                  </defs>
                  <path className="splash-lift splash-shadow fill-card" d={piece.outline} />
                  <path className="fill-paper stroke-paper" strokeWidth="1.5" d={piece.outline} />
                  <g clipPath={`url(#splash-clip-${piece.id})`}>
                    <FrontPage />
                  </g>
                  {/* 뜯긴 자리에 드러나는 흰 섬유 */}
                  {piece.edges.map((edge) => (
                    <g key={edge.line} className={`splash-edge-${edge.line} fill-none stroke-card`} strokeLinejoin="round">
                      <path d={edge.d} strokeWidth="7" />
                      <path d={edge.d} strokeWidth="11" opacity="0.45" />
                    </g>
                  ))}
                </Layer>
              </div>
              <Layer className="splash-shadow">
                <g clipPath={`url(#splash-clip-${piece.id})`}>
                  <g transform={piece.id === "c" ? "translate(393 0) scale(-1 1)" : undefined}>
                    <g transform="translate(0 426) skewX(-7.36) translate(0 -426)">
                      <g className={`splash-roll splash-roll-${piece.id}`}>
                        <rect className="splash-curl" x="-64" y="-20" width="64" height="892" fill="url(#splash-curl-shade)" />
                      </g>
                    </g>
                  </g>
                </g>
              </Layer>
            </div>
          ))}

          {/* 뜯기 직전까지는 온전한 한 장을 덮어 조각 이음매가 비치지 않게 한다 */}
          <Layer className="splash-whole">
            <rect x="-10" y="-10" width="413" height="872" className="fill-paper" />
            <FrontPage />
          </Layer>

          {/* 로고 스크랩 자리를 덮는 시작 버튼 */}
          <button type="button" className="splash-enter" aria-label="trendig 시작하기. 흩어진 뉴스를 산업의 흐름으로" />
        </div>
      </div>
    </>
  );
}
