import { Info } from "lucide-react";
import { FoldCard } from "@/components/fold-card";
import { FoldMemory } from "@/components/fold-memory";
import { TextLink } from "@/components/text-link";
import { getWards } from "@/features/bills/server/loaders/get-bill-wards";
import wardShapes from "@/features/bills/shared/data/ward-shapes.json";
import type { WardShape } from "@/features/bills/shared/utils/ward-map-3d";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import { CityView3d } from "../../client/components/city-view-3d";
import { toMeters, wardSpot } from "../../shared/utils/city-scene";
import { latestBillOf, PLACES } from "../../shared/utils/places";
import { getPlaceBills } from "../loaders/get-place-bills";
import { PlaceBar } from "./place-bar";
import { PlaceCredits } from "./place-credits";

const SHAPES = wardShapes as WardShape[];
const RINGS = SHAPES.flatMap(({ rings }) => rings);

/** 「横浜市の全体を立体で見る」のページの中身 */
export async function City3d() {
  const bills = await getPlaceBills(PLACES.map(latestBillOf));
  const wards = getWards().flatMap((ward) => {
    const shape = SHAPES.find((s) => s.ward === ward);
    return shape ? [{ ward, ...wardSpot(shape.rings) }] : [];
  });
  return (
    <div className="flex flex-col gap-4">
      <FoldMemory />
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold">横浜市の全体を立体で見る</h1>
        <p className="leading-relaxed">
          <Phrased text="市の土地と、86万を超える建物です。なぞると動き、2本の指で広げると近づきます。青い所が、議案の場所です。印を押すと、その議案が出ます。" />
        </p>
      </div>
      <CityView3d
        rings={RINGS}
        wards={wards}
        places={PLACES.map((place) => ({
          id: place.id,
          ward: place.ward,
          name: place.name,
          at: toMeters(place.at),
          yaw: place.yaw,
          bar: <PlaceBar place={place} bill={bills.get(latestBillOf(place))} />,
        }))}
      />
      <TextLink href={routes.places()}>場所を一覧で見る</TextLink>
      <FoldCard
        id="city-3d-notes"
        icon={Info}
        heading="この絵について"
        gist="作り方と出典"
      >
        <div className="flex flex-col gap-3">
          <ul className="flex list-disc flex-col gap-1 pl-5 text-base leading-relaxed">
            <li>
              パソコンでは、マウスのホイールで近づき、右のボタンを押しながら動かすと回ります。
            </li>
            <li>
              建物は、1つずつを箱の形に直しています。屋根の形や細かい出っ張りはありません。
            </li>
            <li>
              離れて見るときは、大きい建物だけを出し、高さを実際より大きく（最大6倍）描いています。近づくと小さい建物も出て、もっと近づくと実際の高さになります。
            </li>
            <li>
              土地の高さは、建物の足元の高さから計算したものです。山や公園など、建物の無い所は正確ではありません。
            </li>
            <li>
              建物の形はおもに2020年に測ったものです。いまと違う所もあります。
            </li>
          </ul>
          <PlaceCredits />
        </div>
      </FoldCard>
    </div>
  );
}
