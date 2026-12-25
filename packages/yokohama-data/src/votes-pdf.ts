import { getDocument, OPS } from "pdfjs-dist/legacy/build/pdf.mjs";
import {
  type PageLayout,
  type PdfSlash,
  type PdfTextItem,
  parseLegend,
  parseVoteDate,
  parseVotePage,
  type VoteRow,
} from "./parse-votes";

/**
 * 議長の列にも斜線が引かれている PDF の、その日の議長。議長は採決に加わらないので、欠席に数えない。
 * （前後の日の PDF では、同じ議員の列がずっと空欄）
 */
const CHAIR_WITH_SLASHES: Record<string, string> = {
  "2021-12-21": "清水富雄",
};

export type PdfPage = { items: PdfTextItem[]; slashes: PdfSlash[] };

type Matrix = [number, number, number, number, number, number];

const multiply = (m: Matrix, n: Matrix): Matrix => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
];

const apply = (m: Matrix, x: number, y: number) => ({
  x: m[0] * x + m[2] * y + m[4],
  y: m[1] * x + m[3] * y + m[5],
});

/** 線を描く命令の中の点。1 つの命令は [種類, x, y, …]（pdf.js の DrawOPS） */
const DRAW = { moveTo: 0, lineTo: 1, curveTo: 2, quadraticCurveTo: 3 } as const;
const NUMBERS_IN: Record<number, number> = {
  [DRAW.moveTo]: 2,
  [DRAW.lineTo]: 2,
  [DRAW.curveTo]: 6,
  [DRAW.quadraticCurveTo]: 4,
};
/** これより縦にも横にも長い線を斜めの線とみなす（表の罫線は、どちらかがほぼ 0） */
const SLASH_MIN = 3;

export type PdfLine = {
  from: { x: number; y: number };
  to: { x: number; y: number };
};

/** 斜めの直線のまん中を集める（座標は PDF のまま） */
export function findSlashes(ops: PdfOps): PdfSlash[] {
  return findLines(ops)
    .filter(
      ({ from, to }) =>
        Math.abs(to.x - from.x) > SLASH_MIN &&
        Math.abs(to.y - from.y) > SLASH_MIN
    )
    .map(({ from, to }) => ({
      x: (from.x + to.x) / 2,
      y: (from.y + to.y) / 2,
    }));
}

type PdfOps = { fnArray: ArrayLike<number>; argsArray: ArrayLike<unknown> };

/** 直線を全部集める（座標は PDF のまま） */
export function findLines(ops: PdfOps): PdfLine[] {
  const found: PdfLine[] = [];
  const stack: Matrix[] = [];
  let matrix: Matrix = [1, 0, 0, 1, 0, 0];
  for (let i = 0; i < ops.fnArray.length; i++) {
    const fn = ops.fnArray[i];
    const args = ops.argsArray[i];
    if (fn === OPS.save) stack.push(matrix);
    else if (fn === OPS.restore) matrix = stack.pop() ?? matrix;
    else if (fn === OPS.transform) matrix = multiply(matrix, args as Matrix);
    else if (fn === OPS.paintFormXObjectBegin) {
      stack.push(matrix);
      const form = (args as [Matrix | null])[0];
      if (form) matrix = multiply(matrix, form);
    } else if (fn === OPS.paintFormXObjectEnd) matrix = stack.pop() ?? matrix;
    else if (fn === OPS.constructPath) {
      const path = (args as [number, [ArrayLike<number> | null]])[1][0];
      if (path) found.push(...linesIn(path, matrix));
    }
  }
  return found;
}

function linesIn(path: ArrayLike<number>, matrix: Matrix): PdfLine[] {
  const found: PdfLine[] = [];
  let from = { x: 0, y: 0 };
  for (let i = 0; i < path.length; ) {
    const kind = path[i];
    const count = NUMBERS_IN[kind] ?? 0;
    if (count > 0) {
      const to = apply(matrix, path[i + count - 1], path[i + count]);
      if (kind === DRAW.lineTo) found.push({ from, to });
      from = to;
    }
    i += count + 1;
  }
  return found;
}

/**
 * PDF のページごとの文字と位置、斜めの線の位置。
 * 市の PDF には、90 度回して置いたページ（議案が x の向き・議員が y の向き）と、
 * 横長のまま置いたページ（議員が x の向き・議案が上から下）がある。
 * 後者は座標を入れ替えて、前者と同じ向き（x＝議案の行・y＝議員の列）にそろえる
 */
export async function readPdfPages(data: Uint8Array): Promise<PdfPage[]> {
  const task = getDocument({ data, verbosity: 0 });
  const doc = await task.promise;
  const pages: PdfPage[] = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    const upright = page.rotate % 180 === 0;
    const top = page.view[3];
    // 行の向きを x、議員の列の向きを y にそろえる
    const place = (x: number, y: number) =>
      upright ? { x: top - y, y: x } : { x, y };
    const items: PdfTextItem[] = [];
    for (const it of content.items) {
      if (!("str" in it) || !it.str.trim()) continue;
      items.push({ s: it.str, ...place(it.transform[4], it.transform[5]) });
    }
    const slashes = findSlashes(await page.getOperatorList()).map((s) =>
      place(s.x, s.y)
    );
    pages.push({ items, slashes });
  }
  await task.destroy();
  return pages;
}

/** 賛否一覧の PDF 1 本を読む（凡例は全ページから集める。表の形は前のページから引き継ぐ） */
export async function parseVotePdf(
  data: Uint8Array
): Promise<{ rows: VoteRow[]; date: string | null }> {
  const pages = await readPdfPages(data);
  const legend = parseLegend(pages.flatMap((p) => p.items));
  const date = parseVoteDate(pages[0]?.items ?? []);
  const chair = date ? CHAIR_WITH_SLASHES[date] : undefined;
  let layout: PageLayout | null = null;
  const rows: VoteRow[] = [];
  for (const { items, slashes } of pages) {
    const page = parseVotePage(items, legend, layout, { slashes, chair });
    rows.push(...page.rows);
    layout = page.layout;
  }
  return { rows, date };
}
