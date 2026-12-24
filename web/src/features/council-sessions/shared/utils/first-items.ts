/** 長い一覧で、初めに見せる件数 */
export const FIRST_ITEMS = 20;
/** 隠れるのが数件だけなら、押す手間をかけさせずに全部見せる */
const FEW = 5;

/** 一覧の初めに見せる件数（全部見せるなら total と同じ） */
export function firstItemCount(total: number, showAll: boolean): number {
  return showAll || total <= FIRST_ITEMS + FEW ? total : FIRST_ITEMS;
}
