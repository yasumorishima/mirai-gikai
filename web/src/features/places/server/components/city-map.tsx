import { getWards } from "@/features/bills/server/loaders/get-bill-wards";
import { CityMapView } from "../../client/components/city-map-view";
import { buildCityMap, pinAt } from "../../shared/utils/city-map";
import { latestBillOf, PLACES } from "../../shared/utils/places";
import type { PlaceBill } from "../loaders/get-place-bills";
import { getPlaceTiming } from "../utils/city-parts";
import { PlaceCard } from "./place-card";

/** 横浜市全体の地図に、立体で見られる所を全部載せたもの */
export function CityMap({ bills }: { bills: ReadonlyMap<string, PlaceBill> }) {
  return (
    <CityMapView
      map={buildCityMap()}
      wards={getWards()}
      places={PLACES.map((place) => ({
        id: place.id,
        ward: place.ward,
        label: place.name,
        pin: pinAt(place.at),
        timing: getPlaceTiming(place).timing,
        card: <PlaceCard place={place} bill={bills.get(latestBillOf(place))} />,
      }))}
    />
  );
}
