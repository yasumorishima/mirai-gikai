type Ring = readonly (readonly number[])[];
export type WardOutline = { ward: string; rings: readonly Ring[] };

/** 区の形の、SVG の path の d */
export const outlinePath = (rings: readonly Ring[]): string =>
  rings
    .map((ring) => `M${ring.map(([x, y]) => `${x} ${y}`).join("L")}Z`)
    .join("");

/** 全部の区が入る viewBox（まわりに pad の余白） */
export function outlineViewBox(shapes: readonly WardOutline[], pad = 8) {
  const points = shapes.flatMap((s) => s.rings.flat());
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  return [
    left - pad,
    top - pad,
    Math.max(...xs) - left + pad * 2,
    Math.max(...ys) - top + pad * 2,
  ].join(" ");
}
