import { Info } from "lucide-react";
import { FoldCard } from "@/components/fold-card";
import { FoldMemory } from "@/components/fold-memory";
import { NoScriptNote } from "@/components/no-script-note";
import { TextLink } from "@/components/text-link";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import { CityView3d } from "../../client/components/city-view-3d";
import { latestBillOf, PLACES } from "../../shared/utils/places";
import { getPlaceBills } from "../loaders/get-place-bills";
import { getCityWards, toCityPlace } from "../utils/city-parts";
import { PlaceBar } from "./place-bar";
import { PlaceCredits } from "./place-credits";

/** 「横浜市の全体を立体で見る」のページの中身 */
export async function City3d() {
  const bills = await getPlaceBills(PLACES.map(latestBillOf));
  return (
    <div className="flex flex-col gap-4">
      <FoldMemory />
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold">横浜市の全体を立体で見る</h1>
        <p className="leading-relaxed noscript:hidden">
          <Phrased text="市の土地と、86万を超える建物です。なぞると動き、2本の指で広げると近づきます。色の付いた所が、議案の場所です。印を押すと、その議案が出ます。" />
        </p>
      </div>
      <NoScriptNote>
        このブラウザでは JavaScript が止まっているため、立体の絵は出せません。
      </NoScriptNote>
      <CityView3d
        wards={getCityWards()}
        places={PLACES.map((place) => ({
          ...toCityPlace(place),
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
              パソコンでは、マウスのホイールで近づき、右のボタンを押しながら動かすと回ります。スマホでは、2本の指をひねるか、右上の「北」を押すと回ります。
            </li>
            <li>
              議案の場所に近づくと、まわりの建物が細かい形になり、地面の写真もはっきりします。ほかの所の建物は、箱の形に直したものです。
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
