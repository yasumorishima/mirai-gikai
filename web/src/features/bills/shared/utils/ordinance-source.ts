import type { OrdinanceAction } from "./ordinance-history";

/** 議案の PDF から読んだ、変わる条例 */
export type OrdinanceChange = {
  /** そのときの条例の名前 */
  name: string;
  action: OrdinanceAction;
  /** 議案で名前も変わるときの、新しい名前 */
  newName?: string;
};

/** 議案ごとの変わる条例と、条例の名前の移り変わり */
export type OrdinanceSource = {
  changesOf: (billId: string) => readonly OrdinanceChange[];
  /** 前の名前を、いちばん新しい名前にする（変わっていなければそのまま） */
  nameNow: (name: string) => string;
  /** いちばん新しい名前から見た、前の名前（新しい順） */
  formerNames: (name: string) => string[];
  /** その条例を変える議案の id（前の名前のときのものも） */
  billIdsChanging: (names: readonly string[]) => string[];
};

/** entries は時間の順（ordinance-changes.json の並び） */
export function createOrdinanceSource(
  entries: readonly { billId: string; changes: readonly OrdinanceChange[] }[]
): OrdinanceSource {
  const byBill = new Map(entries.map((e) => [e.billId, e.changes]));
  const next = new Map(
    entries.flatMap(({ changes }) =>
      changes.flatMap(({ name, newName }) =>
        newName && newName !== name ? [[name, newName] as const] : []
      )
    )
  );
  const nameNow = (name: string) => {
    // 元の名前に戻す議案があっても、回り続けないようにする
    const seen = new Set<string>();
    let now = name;
    for (;;) {
      const newer = next.get(now);
      if (!newer || seen.has(now)) return now;
      seen.add(now);
      now = newer;
    }
  };
  return {
    changesOf: (billId) => byBill.get(billId) ?? [],
    nameNow,
    formerNames: (name) =>
      [...next.keys()]
        .filter((old) => old !== name && nameNow(old) === name)
        .reverse(),
    billIdsChanging: (names) => {
      const wanted = new Set(names.map(nameNow));
      return entries.flatMap(({ billId, changes }) =>
        changes.some(({ name }) => wanted.has(nameNow(name))) ? [billId] : []
      );
    },
  };
}

export const NO_ORDINANCE_SOURCE = createOrdinanceSource([]);
