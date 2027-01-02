import {
  describeCounts,
  NOT_DECIDED,
} from "@/features/years/shared/utils/year-view";
import { compareJaNumeric } from "@/lib/utils/compare-ja";

export type Petition = {
  id: string;
  bill_number: string | null;
  /** 出された定例会の名前 */
  sessionName: string;
  /** 出された定例会の始まりの日。並べ替えと年に使う */
  startDate: string;
  tags: readonly { id: string }[];
  /** 採択・不採択など。まだなら NOT_DECIDED */
  result: string;
};

/** 結果の並び（ほかは出てきた順） */
const RESULT_ORDER = ["採択", "不採択"];

export const PETITION_RESULT_NOTES: Readonly<Record<string, string>> = {
  採択: "受け入れると決めたもの",
  不採択: "受け入れないと決めたもの",
  取り下げ: "出した人が取り下げたもの",
  [NOT_DECIDED]: "話し合いを続けているものなど",
};

/** 結果ごとの数 */
export function countResults(
  petitions: readonly Petition[]
): { label: string; count: number }[] {
  return [...new Set([...RESULT_ORDER, ...petitions.map((p) => p.result)])]
    .map((label) => ({
      label,
      count: petitions.filter((p) => p.result === label).length,
    }))
    .filter(({ count }) => count > 0);
}

/** 出された定例会の年（西暦） */
export const petitionYear = (petition: Petition) =>
  Number(petition.startDate.slice(0, 4));

/** 年（西暦）ごとにまとめる。新しい回が先、同じ回は番号の順 */
export function groupPetitionsByYear(
  petitions: readonly Petition[]
): { year: number; gist: string; petitions: Petition[] }[] {
  const byYear = new Map<number, Petition[]>();
  const sorted = [...petitions].sort(
    (a, b) =>
      b.startDate.localeCompare(a.startDate) ||
      compareJaNumeric(a.bill_number ?? "", b.bill_number ?? "")
  );
  for (const petition of sorted) {
    const year = petitionYear(petition);
    byYear.set(year, [...(byYear.get(year) ?? []), petition]);
  }
  return [...byYear].map(([year, own]) => ({
    year,
    gist: describeCounts(
      own.map((p) => p.result),
      RESULT_ORDER
    ),
    petitions: own,
  }));
}
