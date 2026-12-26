/**
 * 화면을 옮길 때·내용을 불러올 때 화면을 꽉 채우는 로딩 (오너가 준 땅속 두더지 그림 기준, 941×1672).
 * 두더지는 굴 끝에서 오른쪽을 보고 제자리에서 땅을 파고, 흙과 굴이 오른쪽 → 왼쪽으로 흘러가 앞으로 파 나가는 것처럼 보인다.
 * 그림은 public/loading: soil(굴 없는 흙, 좌우 반전으로 이어 붙임) · tunnel(굴 구간 반복) · tunnel-end(굴 앞 끝)
 * · mole-body / mole-arm(두더지를 몸통과 앞발로 나눈 것, 같은 450×200 판에 같은 자리). 땀방울은 SVG 로 그린다.
 * 흙·굴 그림은 앱 색(차콜 #292D32 ↔ 종이색 #F5F5F3) 사이 톤으로 다시 칠했다(오너 요청: 앱과 색 톤 맞추기). 두더지만 원래 색.
 * 움직임은 globals.css 의 .dig-*. 0.15초 안에 끝나는 로딩은 깜박이지 않게 아예 보이지 않는다.
 * 움직임 줄이기 설정이면 멈춘 그림만 보인다.
 */

/** 굴 앞 끝에서 파낸 흙덩이 [x, y, 크기] (그림 좌표). 0.1초씩 어긋나게 떨어진다 */
const PEBBLES: [number, number, number][] = [
  [742, 900, 1.1],
  [758, 936, 0.8],
  [736, 962, 1.2],
  [764, 912, 0.7],
  [748, 948, 0.9],
];

/** 땀방울 [x, y, 움직임, 지연초]: back 뒤로 튐 · up 위로 튐 · slide 볼을 타고 흐름 */
const SWEAT: [number, number, "back" | "up" | "slide", number][] = [
  [598, 864, "back", 0],
  [634, 868, "up", 0.45],
  [652, 902, "slide", 0.2],
];

export function PageLoading({ label = "소식을 파내는 중이에요" }: { label?: string }) {
  return (
    <div role="status" className="dig fixed inset-y-0 left-1/2 z-[90] w-full max-w-[393px] -translate-x-1/2 overflow-hidden">
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 941 1672" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <defs>
          {/* 굴은 굴 앞 끝까지만. 그 오른쪽은 아직 안 판 흙 */}
          <clipPath id="dig-tunnel-clip">
            <rect x="-200" y="700" width="940" height="420" />
          </clipPath>
        </defs>

        <g className="dig-soil">
          <image href="/loading/soil.webp" x="0" y="0" width="1882" height="1672" />
          <image href="/loading/soil.webp" x="1882" y="0" width="1882" height="1672" />
        </g>

        <g clipPath="url(#dig-tunnel-clip)">
          <g className="dig-tunnel">
            <image href="/loading/tunnel.webp" x="-200" y="770" width="732" height="290" />
            <image href="/loading/tunnel.webp" x="532" y="770" width="732" height="290" />
            <image href="/loading/tunnel.webp" x="1264" y="770" width="732" height="290" />
          </g>
        </g>
        <image href="/loading/tunnel-end.webp" x="680" y="760" width="250" height="310" />

        {PEBBLES.map(([x, y, k], i) => (
          <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
            <g className="dig-pebble" style={{ animationDelay: `${i * 0.1}s` }}>
              <g transform={`scale(${k})`}>
                <polygon points="-11,3 -6,-9 5,-11 12,-1 7,9 -5,10" fill="#8a8d91" />
                <polygon points="-6,-9 5,-11 12,-1 1,0" fill="#c9c9c6" />
              </g>
            </g>
          </g>
        ))}

        <g className="dig-mole">
          <image href="/loading/mole-body.webp" x="340" y="820" width="450" height="200" />
          {/* 앞발: 어깨(585, 972)를 축으로 들어 올려 흙벽을 긁었다 내린다 */}
          <g className="dig-arm">
            <image href="/loading/mole-arm.webp" x="340" y="820" width="450" height="200" />
          </g>
          {/* 땀: 머리 위에서 두 방울이 튀어 날아가고, 한 방울은 볼을 타고 흘러내린다 */}
          {SWEAT.map(([x, y, kind, delay]) => (
            <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
              <g className={`dig-sweat dig-sweat-${kind}`} style={{ animationDelay: `${delay}s` }}>
                <path d="M0 -14C5 -6 9 -1 9 5A9 9 0 0 1 -9 5C-9 -1 -5 -6 0 -14Z" fill="#d6f1ff" stroke="#86c3e8" strokeWidth="2" />
                <ellipse cx="-3" cy="3" rx="2.2" ry="3.4" fill="#fff" />
              </g>
            </g>
          ))}
        </g>
      </svg>
      <p className="absolute inset-x-0 top-[67%] mx-auto w-fit rounded-full bg-paper/12 px-4 py-2 t-body-sm text-paper">
        {label}
      </p>
    </div>
  );
}
