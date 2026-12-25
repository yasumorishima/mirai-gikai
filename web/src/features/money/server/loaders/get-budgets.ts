import "server-only";
// 予算の議案の表をまとめたもの（packages/yokohama-data の build-budgets で作る）
import budgets from "../../../../../../data/yokohama/budgets.json";
import {
  type Budget,
  type BudgetPlace,
  findBudgetPlace,
} from "../../shared/utils/budget-view";

/** 一般会計の当初予算（新しい年度が先） */
export const getBudgets = (): readonly Budget[] =>
  budgets as unknown as Budget[];

/** その議案が「市のお金」の図のどこに出てくるか（年度と、その場所） */
export const getBudgetPlace = (billId: string): BudgetPlace | null =>
  findBudgetPlace(getBudgets(), billId);
