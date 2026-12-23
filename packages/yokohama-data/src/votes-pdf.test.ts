import { OPS } from "pdfjs-dist/legacy/build/pdf.mjs";
import { describe, expect, it } from "vitest";
import { findSlashes } from "./votes-pdf";

const MOVE = 0;
const LINE = 1;
const CURVE = 2;

const run = (...ops: [number, unknown][]) =>
  findSlashes({
    fnArray: ops.map(([fn]) => fn),
    argsArray: ops.map(([, args]) => args),
  });

const path = (...numbers: number[]): [number, unknown] => [
  OPS.constructPath,
  [OPS.stroke, [numbers], null],
];

describe("findSlashes", () => {
  it("斜めの線のまん中を返し、縦横の罫線は返さない", () => {
    expect(
      run(
        path(MOVE, 10, 10, LINE, 20, 30),
        path(MOVE, 0, 0, LINE, 100, 0, LINE, 100, 50)
      )
    ).toEqual([{ x: 15, y: 20 }]);
  });

  it("曲線のあとの線は、曲線の終わりから数える", () => {
    expect(
      run(path(MOVE, 0, 0, CURVE, 1, 1, 2, 2, 10, 10, LINE, 20, 20))
    ).toEqual([{ x: 15, y: 15 }]);
  });

  it("拡大と移動を反映し、restore で元に戻す", () => {
    const line = path(MOVE, 0, 0, LINE, 10, 10);
    expect(
      run(
        [OPS.save, null],
        [OPS.transform, [2, 0, 0, 2, 100, 0]],
        line,
        [OPS.restore, null],
        line
      )
    ).toEqual([
      { x: 110, y: 10 },
      { x: 5, y: 5 },
    ]);
  });
});
