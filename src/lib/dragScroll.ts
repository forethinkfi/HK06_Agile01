/** 이만큼(px) 끌면 다음 카드로 넘긴다. 덜 끌면 제자리로 */
const FLICK = 40;

/** 가장 가까운 멈춤 위치의 순번 */
function nearest(stops: number[], at: number): number {
  return stops.reduce((best, s, i) => (Math.abs(s - at) < Math.abs(stops[best] - at) ? i : best), 0);
}

/**
 * 마우스로 끌다 놓았을 때 멈출 위치. stops 는 카드마다의 멈춤 위치(오름차순), from·to 는 끌기 전후 스크롤 위치.
 * 가까운 카드에 멈추되, 조금만 끌어도 끈 방향으로 한 장은 넘어간다.
 */
export function dragStop(stops: number[], from: number, to: number): number {
  if (stops.length === 0) return to;
  const start = nearest(stops, from);
  let i = nearest(stops, to);
  if (i === start && Math.abs(to - from) >= FLICK) i += to > from ? 1 : -1;
  return stops[Math.min(Math.max(i, 0), stops.length - 1)];
}
