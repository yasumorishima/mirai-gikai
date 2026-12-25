import "server-only";
// 予算の議案の表をまとめたもの（packages/yokohama-data の build-budgets で作る）
import budgets from "../../../../../../data/yokohama/budgets.json";
import type { Budget } from "../../shared/utils/budget-view";

/** 一般会計の当初予算（新しい年度が先） */
export const getBudgets = (): readonly Budget[] =>
  budgets as unknown as Budget[];

/** その議案が当初予算なら、その年度 */
export const getBudgetYear = (billId: string): number | undefined =>
  getBudgets().find((b) => b.billId === billId)?.fiscalYear;
