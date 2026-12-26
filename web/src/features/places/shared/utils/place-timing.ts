import type { Work } from "@/features/works/shared/utils/works-view";
import { formatDateJa } from "@/lib/utils/date";
import type { Place } from "./places";

/** 契約の期限で分けた、場所の色。並びは、色の説明に出す順 */
export const TIMINGS = [
  { timing: "ahead", label: "契約の期限がこれから" },
  { timing: "past", label: "契約の期限を過ぎた" },
  { timing: "none", label: "期限の分かる契約がない" },
] as const;

export type Timing = (typeof TIMINGS)[number]["timing"];

export type PlaceTiming = {
  timing: Timing;
  /** その場所の契約のうち、いちばん遅い期限（YYYY-MM-DD） */
  until: string | null;
  /** できたあとの手入れまでまとめてまかせる契約か */
  longTerm: boolean;
};

/**
 * その場所の契約の、いちばん遅い期限で分ける。
 * 分かるのは期限だけで、工事が終わったかどうかは市会の資料からは分からない
 */
export function timingOf(
  { billIds, older }: Pick<Place, "billIds" | "older">,
  works: readonly Pick<Work, "billId" | "until" | "longTerm">[],
  today: string
): PlaceTiming {
  const [last] = [
    ...works.filter((w) => billIds.includes(w.billId)),
    ...(older ? [older] : []),
  ]
    .flatMap(({ until, longTerm }) => (until ? [{ until, longTerm }] : []))
    .sort((a, b) => b.until.localeCompare(a.until));
  if (!last) return { timing: "none", until: null, longTerm: false };
  // 期限の日は、まだ過ぎていない
  return { timing: last.until >= today ? "ahead" : "past", ...last };
}

/** 一覧に出す小さい絵。建物の色が、契約の期限の分け方と同じもの */
export const smallPicture = (id: string, timing: Timing) =>
  `/places/${id}-small${timing === "past" ? "" : `-${timing}`}.webp`;

/** 色が見えなくても分かるように、期限を文でも書く */
export function describeTiming({ timing, until, longTerm }: PlaceTiming) {
  if (timing === "none" || !until) return "期限の分かる契約はありません";
  const date = `契約の期限は${formatDateJa(until)}`;
  const long = longTerm ? "（できたあとの手入れもまとめてまかせる契約）" : "";
  return `${date}${timing === "past" ? "（過ぎています）" : ""}${long}`;
}
