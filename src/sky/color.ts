const STOPS: [number, [number, number, number]][] = [
  [-0.4, [170, 191, 255]],
  [0.0, [202, 215, 255]],
  [0.4, [248, 247, 255]],
  [0.8, [255, 244, 234]],
  [1.2, [255, 210, 161]],
  [1.6, [255, 181, 107]],
  [2.0, [255, 138, 92]],
  [2.5, [255, 107, 74]],
];

export function starColor(ci: number): string {
  const x = Number.isFinite(ci) ? ci : 0.65;
  if (x <= STOPS[0][0]) {
    const c = STOPS[0][1];
    return `rgb(${c[0]},${c[1]},${c[2]})`;
  }
  for (let i = 1; i < STOPS.length; i++) {
    const [x1, c1] = STOPS[i];
    if (x <= x1) {
      const [x0, c0] = STOPS[i - 1];
      const t = (x - x0) / (x1 - x0);
      const c = c0.map((v, j) => Math.round(v + (c1[j] - v) * t));
      return `rgb(${c[0]},${c[1]},${c[2]})`;
    }
  }
  const c = STOPS[STOPS.length - 1][1];
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}
