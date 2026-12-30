import "server-only";
// 指定管理者を決めた議案の表（packages/yokohama-data の build-managers で作る）
import places from "../../../../../../data/yokohama/facility-places.json";
import managers from "../../../../../../data/yokohama/managers.json";
import {
  type FacilityKind,
  type FacilityPlace,
  facilitiesOn,
  type ManagerBill,
  mainKindOf,
  type PlacedFacility,
} from "../../shared/utils/facilities-view";
import {
  managerPeriodOf,
  otherTermsOf,
} from "../../shared/utils/manager-terms";

const all: readonly ManagerBill[] = managers;

const placeOf = places as Readonly<Record<string, FacilityPlace>>;
const NO_PLACE: FacilityPlace = { wards: [], users: null, costK: null };

export const getFacilities = (today: string): PlacedFacility[] =>
  facilitiesOn(all, today).map((f) => ({
    ...f,
    ...(placeOf[f.name] ?? NO_PLACE),
  }));

/** 指定管理者を決めた議案なら、まかせる期間と、同じ施設のほかの議案 */
export const getManagerTerms = (billId: string) => ({
  period: managerPeriodOf(all.find((b) => b.billId === billId)),
  others: otherTermsOf(all, billId),
});

/** 指定管理者を決めた議案なら、その施設の種類。ほかの議案なら null */
export function getFacilityKindOfBill(billId: string): FacilityKind | null {
  const rows = all.find((b) => b.billId === billId)?.rows ?? [];
  return mainKindOf(rows.map((row) => row.facility));
}
