export type NeighborBills<T> = {
  /** 一覧で 1 つ前・1 つ後ろの議案（端なら null） */
  previous: T | null;
  next: T | null;
  /** 一覧の何番目か（1 から） */
  position: number;
  total: number;
};

/** 定例会の一覧の並びで、前後の議案を取り出す。一覧に無い・1 件だけなら null */
export function findNeighborBills<T extends { id: string }>(
  bills: readonly T[],
  id: string
): NeighborBills<T> | null {
  const index = bills.findIndex((b) => b.id === id);
  if (index < 0 || bills.length < 2) return null;
  return {
    previous: bills[index - 1] ?? null,
    next: bills[index + 1] ?? null,
    position: index + 1,
    total: bills.length,
  };
}
