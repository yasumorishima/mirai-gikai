import {
  House,
  Landmark,
  type LucideIcon,
  Recycle,
  School,
  TrafficCone,
} from "lucide-react";
import { FoldCard } from "@/components/fold-card";
import { FoldGroup } from "@/components/fold-group";
import { FoldMemory } from "@/components/fold-memory";
import { PageBody } from "@/components/layouts/page-body";
import { RestFold } from "@/components/rest-fold";
import { TextLink } from "@/components/text-link";
import { PageShare } from "@/features/bills/server/components/share/page-share";
import { getWards } from "@/features/bills/server/loaders/get-bill-wards";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import {
  groupPlaces,
  latestBillOf,
  PLACES,
  type Place,
  type PlaceKind,
} from "../../shared/utils/places";
import { getPlaceBills } from "../loaders/get-place-bills";
import { CityBanner } from "./city-banner";
import { CityMap } from "./city-map";
import { PlaceCard } from "./place-card";
import { PlaceCredits } from "./place-credits";

const KIND_ICONS: Record<PlaceKind, LucideIcon> = {
  civic: Landmark,
  school: School,
  life: House,
  road: TrafficCone,
  waste: Recycle,
};

/** 1 つの種類で、初めから見せる場所の数（2 列でも 3 列でも行がそろう数） */
const FIRST = 6;
/** 残りが 1 か所だけなら、畳んでも短くならない */
const firstOf = (places: readonly Place[]) =>
  places.length <= FIRST + 1 ? places.length : FIRST;

/** 「立体で見る市の建物と工事」のページの中身。押すと、その場所の議案の立体の欄へ行く */
export async function PlaceList() {
  const bills = await getPlaceBills(PLACES.map(latestBillOf));
  const groups = groupPlaces(PLACES, getWards());
  return (
    <PageBody
      wide
      end={
        <>
          <PageShare
            message="立体で見る市の建物と工事"
            path={routes.places()}
          />
          <FoldCard
            id="places-notes"
            heading="この一覧の作り方"
            gist="載せている場所と、絵の元"
            level={3}
            size="lg"
          >
            <p className="text-sm leading-relaxed">
              <Phrased text="議案に場所が書かれていて、地図と空からの写真で確かめられたものだけです。建物を1つに決められるものは色を付け、道や橋、建て替える所、建物を決めきれない所は輪で囲みました。色は契約の期限で分けていて、期限の日を過ぎると変わります。長い道路や港の工事と、場所がはっきりしないものは載せていません。" />
            </p>
            <p className="text-sm leading-relaxed">
              <Phrased text="絵は、おもに2020年に測った形です。そのあとに建ったり、なくなったりした建物は、いまとちがいます。" />
            </p>
            <PlaceCredits />
            <p className="text-sm leading-relaxed">
              <Phrased text="市の全体の地図の、区の形は国のデータを加工したものです。印の位置は、おおよその目安です。" />
            </p>
            <TextLink href={routes.photoCredits()}>写真と地図の出典</TextLink>
          </FoldCard>
        </>
      }
    >
      <div className="flex flex-col gap-6">
        <FoldMemory />
        <div className="flex flex-col gap-3">
          <h1 className="text-2xl font-bold">立体で見る市の建物と工事</h1>
          <p className="leading-relaxed">
            <Phrased text="市会で決めた工事や契約の場所を、まわりの建物ごと、空から見た絵で見られます。押すと、その議案のページで、そこから市の全体まで動かして見られます。" />
          </p>
        </div>
        <CityBanner />
        <CityMap bills={bills} />
        <h2 className="text-lg font-bold">種類ごとに見る</h2>
        <FoldGroup>
          {groups.map(({ kind, label, places }, i) => (
            <FoldCard
              key={kind}
              id={`places-${kind}`}
              icon={KIND_ICONS[kind]}
              heading={label}
              gist={`${places.length}か所`}
              level={3}
              size="lg"
              open={i === 0}
            >
              <Cards places={places.slice(0, firstOf(places))} bills={bills} />
              {places.length > firstOf(places) && (
                <RestFold
                  id={`places-${kind}-more`}
                  label={`残りの${places.length - firstOf(places)}か所`}
                >
                  <Cards places={places.slice(firstOf(places))} bills={bills} />
                </RestFold>
              )}
            </FoldCard>
          ))}
        </FoldGroup>
      </div>
    </PageBody>
  );
}

function Cards({
  places,
  bills,
}: {
  places: readonly Place[];
  bills: Awaited<ReturnType<typeof getPlaceBills>>;
}) {
  return (
    // <li> だと、ふりがなが中身を書き換えて Link が効かなくなる
    <div
      role="list"
      className="grid grid-cols-2 gap-2 md:grid-cols-3 wide:grid-cols-6 large-font:max-[499px]:grid-cols-1 big-text:grid-cols-1 big-text:md:grid-cols-2"
    >
      {places.map((place) => (
        <div role="listitem" key={place.id} className="flex break-inside-avoid">
          <PlaceCard place={place} bill={bills.get(latestBillOf(place))} />
        </div>
      ))}
    </div>
  );
}
