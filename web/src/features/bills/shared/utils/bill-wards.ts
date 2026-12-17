/** 区ごとのボタン（件数つき） */
export type WardChip = { ward: string; count: number };

/** 議案の id → 区（要約の wards: をまとめた bill-wards.json の形） */
export type BillWards = Readonly<Record<string, readonly string[]>>;

/** 受け取った文字が区の名前なら、その名前（知らない名前は undefined。DB に問い合わせない） */
export function findWard(
  wards: readonly string[],
  value: string | undefined
): string | undefined {
  if (!value) return undefined;
  const v = value.trim().normalize("NFC");
  return wards.find((w) => w === v);
}

/** その区に場所がある議案の id（並びは id の順。表示の並びは呼び出し側で決める） */
export function billIdsInWard(billWards: BillWards, ward: string): string[] {
  return Object.keys(billWards)
    .filter((id) => billWards[id].includes(ward))
    .sort();
}

/** 区ごとの議案の数（区の並びは市の並びの順のまま。0 件の区も入れる） */
export function countBillsByWard(
  billWards: BillWards,
  wards: readonly string[]
): WardChip[] {
  const counts = new Map(wards.map((w) => [w, 0]));
  for (const list of Object.values(billWards)) {
    for (const w of new Set(list)) {
      const n = counts.get(w);
      if (n !== undefined) counts.set(w, n + 1);
    }
  }
  return wards.map((ward) => ({ ward, count: counts.get(ward) ?? 0 }));
}
