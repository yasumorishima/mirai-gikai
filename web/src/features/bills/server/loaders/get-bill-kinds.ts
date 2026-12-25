import "server-only";
import { cache } from "react";
import {
  isOfKind,
  SEARCH_KINDS,
  type SearchKind,
  type SearchKindInfo,
} from "../../shared/utils/search-kinds";
import { getBillFacts } from "./get-bill-facts";
import { isSplitVote } from "./get-bill-votes";

export type KindChip = SearchKindInfo & { count: number };

/** 「種類で探す」のボタン（議案のある種類だけ） */
export const getKindChips = cache(async (): Promise<KindChip[]> => {
  const bills = await getBillFacts();
  return SEARCH_KINDS.map((info) => ({
    ...info,
    count: bills.filter((b) => isOfKind(b, info.kind, isSplitVote)).length,
  })).filter(({ count }) => count > 0);
});

/** その種類の公開議案 */
export const getBillsOfKind = cache(async (kind: SearchKind) =>
  (await getBillFacts()).filter((b) => isOfKind(b, kind, isSplitVote))
);
