import "server-only";
// 指定管理者を決めた議案の表（packages/yokohama-data の build-managers で作る）
import managers from "../../../../../../data/yokohama/managers.json";
import {
  type Facility,
  type FacilityKind,
  facilitiesOn,
  type ManagerBill,
  mainKindOf,
} from "../../shared/utils/facilities-view";

const all: readonly ManagerBill[] = managers;

export const getFacilities = (today: string): Facility[] =>
  facilitiesOn(all, today);

/** 指定管理者を決めた議案なら、その施設の種類。ほかの議案なら null */
export function getFacilityKindOfBill(billId: string): FacilityKind | null {
  const rows = all.find((b) => b.billId === billId)?.rows ?? [];
  return mainKindOf(rows.map((row) => row.facility));
}
