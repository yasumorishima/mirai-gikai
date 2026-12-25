import "server-only";
// 市会で決めた契約の、いまの金額と期限（packages/yokohama-data の build-contracts で作る）
import contracts from "../../../../../../data/yokohama/contracts.json";
import {
  type Contract,
  findContract,
  toWork,
  type Work,
} from "../../shared/utils/works-view";

const all = contracts as readonly Contract[];

/** 決めたときの額・期限と、あとで変えたもの */
export const getContracts = (): readonly Contract[] => all;

/** 期限の早い順 */
export const getWorks = (): Work[] => all.map(toWork);

export const getContractOfBill = (billId: string): Contract | null =>
  findContract(all, billId);
