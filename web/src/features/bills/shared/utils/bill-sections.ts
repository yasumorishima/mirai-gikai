import type { BillStatusEnum } from "../types";
import { RESULT_LABELS } from "./bill-progress";
import { NO_OBJECTION_LABEL, NO_OBJECTION_RESULT } from "./bill-result-label";

export type BillSection = { id: string; label: string };

/** 議案のページの、題と要約のある所の id（下の欄から戻るため） */
export const BILL_TOP_ID = "bill-top";

/** 本文の n 番目（1 から）の見出しの id。rehype-section-ids が同じ順に付ける */
export const billSectionId = (n: number) => `section-${n}`;

/**
 * 要約の本文の「## 見出し」を、目次に出す短い言葉にする（「理由（議案に書かれている範囲）」→「理由」）。
 * 短くすると同じ言葉が並ぶときは、見分けられるように元の見出しのまま出す。
 */
export function listBillSections(markdown: string): BillSection[] {
  const titles = [...markdown.matchAll(/^## +(.+?)\s*$/gm)].map(
    ([, title]) => title
  );
  const shorts = titles.map((t) => t.replace(/（[^（）]*）$/, "") || t);
  return titles.map((title, i) => {
    const same = shorts.filter((short) => short === shorts[i]).length;
    return {
      id: billSectionId(i + 1),
      label: same > 1 ? title : shorts[i],
    };
  });
}

/** 目次を畳んだままでも、中に何があるか分かる一言（本文より下の欄を先に、2 つまで） */
export function contentsGist(sections: readonly BillSection[]): string {
  const below = sections.filter((s) => !s.id.startsWith("section-"));
  const names = (below.length > 0 ? below : sections)
    .slice(0, 2)
    .map((s) => s.label)
    .join("、");
  return sections.length > 2 ? `${names}など${sections.length}つ` : names;
}

/**
 * 本文の終わりの「結果：可決」を外す。すぐ下の「どう決まったか」に同じ結果が出ているのに、
 * 「ことばの説明」の続きに見えてしまうため。
 * 「附帯意見を付し可決」のような原文は、そこに備考（statusNote）として出ているときだけ外す。
 */
export function dropShownResult(
  markdown: string,
  status: BillStatusEnum,
  resultLabel: string | null,
  statusNote: string | null = null
): string {
  const shown = resultLabel ?? RESULT_LABELS[status];
  if (!shown) return markdown;
  const last = markdown.match(/\n+結果：(.+?)\s*$/);
  if (!last) return markdown;
  const same =
    last[1] === shown ||
    last[1] === statusNote ||
    (last[1] === NO_OBJECTION_RESULT && shown === NO_OBJECTION_LABEL);
  return same ? `${markdown.slice(0, last.index)}\n` : markdown;
}
