"use client";

import { cellPaths } from "../../shared/utils/faction-cells";

/** 1 段に並べる数（幅 320px でも、押せる行の中に入る） */
const COLUMNS = 20;

/** 採決 1 つを四角 1 つにした並び（飾り。数は文字でも出す）。長いので 1 つの図にする */
export function FactionCells({ cells }: { cells: string }) {
  const { fill, line, width, height } = cellPaths(cells, COLUMNS);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      className="h-auto max-w-full shrink-0 stroke-mirai-mark [print-color-adjust:exact] forced-colors:stroke-[CanvasText]"
      aria-hidden="true"
    >
      <path
        d={line}
        strokeWidth="1.5"
        className="fill-white forced-colors:fill-[Canvas]"
      />
      <path
        d={fill}
        strokeWidth="0"
        className="fill-mirai-mark forced-colors:fill-[CanvasText]"
      />
    </svg>
  );
}
