import "server-only";
import {
  accountOf,
  buildAccountHistory,
} from "../../shared/utils/account-history";
import { getBillFacts } from "./get-bill-facts";

/** 同じ会計の、ほかの予算・決算の議案（予算・決算の議案でなければ読まずに null） */
export async function getAccountHistory(bill: { id: string; name: string }) {
  if (!accountOf(bill.name)) return null;
  return buildAccountHistory(bill, await getBillFacts());
}
