import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import {
  type PageLayout,
  type PdfTextItem,
  parseLegend,
  parseVoteDate,
  parseVotePage,
  type VoteRow,
} from "./parse-votes";

/**
 * PDF のページごとの文字と位置。
 * 市の PDF には、90 度回して置いたページ（議案が x の向き・議員が y の向き）と、
 * 横長のまま置いたページ（議員が x の向き・議案が上から下）がある。
 * 後者は座標を入れ替えて、前者と同じ向き（x＝議案の行・y＝議員の列）にそろえる
 */
export async function readPdfItems(data: Uint8Array): Promise<PdfTextItem[][]> {
  const task = getDocument({ data, verbosity: 0 });
  const doc = await task.promise;
  const pages: PdfTextItem[][] = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    const upright = page.rotate % 180 === 0;
    const top = page.view[3];
    const items: PdfTextItem[] = [];
    for (const it of content.items) {
      if (!("str" in it) || !it.str.trim()) continue;
      const [rawX, rawY] = [it.transform[4], it.transform[5]];
      items.push(
        upright
          ? { s: it.str, x: top - rawY, y: rawX }
          : { s: it.str, x: rawX, y: rawY }
      );
    }
    pages.push(items);
  }
  await task.destroy();
  return pages;
}

/** 賛否一覧の PDF 1 本を読む（凡例は全ページから集める。表の形は前のページから引き継ぐ） */
export async function parseVotePdf(
  data: Uint8Array
): Promise<{ rows: VoteRow[]; date: string | null }> {
  const pages = await readPdfItems(data);
  const legend = parseLegend(pages.flat());
  let layout: PageLayout | null = null;
  const rows: VoteRow[] = [];
  for (const items of pages) {
    const page = parseVotePage(items, legend, layout);
    rows.push(...page.rows);
    layout = page.layout;
  }
  return { rows, date: parseVoteDate(pages[0] ?? []) };
}
