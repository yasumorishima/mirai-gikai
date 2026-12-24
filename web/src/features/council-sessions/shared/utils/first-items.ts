/** 長い一覧で、初めに見せる件数（スマホで 2 画面ほど） */
export const FIRST_ITEMS = 10;
/** 隠れるのが数件だけなら、押す手間をかけさせずに全部見せる */
const FEW = 5;

/** 一覧の初めに見せる件数（全部見せるなら total と同じ） */
export function firstItemCount(total: number, showAll: boolean): number {
  return showAll || total <= FIRST_ITEMS + FEW ? total : FIRST_ITEMS;
}
