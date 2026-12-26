import "server-only";
import { getWards } from "@/features/bills/server/loaders/get-bill-wards";
import wardShapes from "@/features/bills/shared/data/ward-shapes.json";
import type { WardShape } from "@/features/bills/shared/utils/ward-map-3d";
import { todayInJapan } from "@/features/council-sessions/shared/utils/session-period";
import { getWorks } from "@/features/works/server/loaders/get-works";
import type { CityPlace, CityWard } from "../../client/components/city-view-3d";
import { toMeters, wardSpot } from "../../shared/utils/city-scene";
import { describeTiming, timingOf } from "../../shared/utils/place-timing";
import {
  firstDistance,
  latestBillOf,
  type Place,
} from "../../shared/utils/places";

const SHAPES = wardShapes as WardShape[];

/** 市の全体の立体に出す、区の真ん中と離れ方 */
export function getCityWards(): CityWard[] {
  return getWards().flatMap((ward) => {
    const shape = SHAPES.find((s) => s.ward === ward);
    return shape ? [{ ward, ...wardSpot(shape.rings) }] : [];
  });
}

/** その場所の契約の期限が、これからか、過ぎたか（きょうの日付で決まる） */
export const getPlaceTiming = (place: Place) =>
  timingOf(place, getWorks(), todayInJapan());

/** 市の全体の立体に出す、議案の場所 */
export function toCityPlace(place: Place): CityPlace {
  const at = toMeters(place.at);
  const [east, north, top] = place.peak;
  const timing = getPlaceTiming(place);
  return {
    id: place.id,
    ward: place.ward,
    name: place.name,
    at,
    pin: { x: at.x + east, y: at.y + north },
    yaw: place.yaw,
    distance: firstDistance(place),
    top,
    ring: place.shape === "spot",
    billId: latestBillOf(place),
    timing: timing.timing,
    deadline: describeTiming(timing),
  };
}
