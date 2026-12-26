import {
  Building2,
  House,
  Landmark,
  type LucideIcon,
  Recycle,
  School,
  TrafficCone,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { FoldCard } from "@/components/fold-card";
import { FoldMemory } from "@/components/fold-memory";
import { PRESS_CLASS } from "@/components/press-style";
import { getWards } from "@/features/bills/server/loaders/get-bill-wards";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import {
  groupPlaces,
  latestBillOf,
  PLACES,
  type Place,
  type PlaceKind,
  SHAPES,
} from "../../shared/utils/places";
import { PlaceCredits } from "./place-credits";

const KIND_ICONS: Record<PlaceKind, LucideIcon> = {
  civic: Landmark,
  school: School,
  life: House,
  road: TrafficCone,
  waste: Recycle,
};

/** 「立体で見る市の建物と工事」のページの中身。押すと、その場所の議案の立体の欄へ行く */
export function PlaceList() {
  const groups = groupPlaces(PLACES, getWards());
  return (
    <div className="flex flex-col gap-6">
      <FoldMemory />
      <div className="flex flex-col gap-3">
        <h1 className="text-2xl font-bold">立体で見る市の建物と工事</h1>
        <p className="leading-relaxed">
          <Phrased text="市会で決めた工事や契約の場所を、まわりの建物ごと、空から見た絵で見られます。押すと、その議案のページで絵を回せます。" />
        </p>
      </div>
      {groups.map(({ kind, label, places }, i) => (
        <FoldCard
          key={kind}
          id={`places-${kind}`}
          icon={KIND_ICONS[kind]}
          heading={label}
          gist={`${places.length}か所`}
          open={i === 0}
        >
          {/* <li> だと、ふりがなが中身を書き換えて Link が効かなくなる */}
          <div
            role="list"
            className="grid grid-cols-2 gap-2 md:grid-cols-3 big-text:grid-cols-1 big-text:md:grid-cols-2"
          >
            {places.map((place) => (
              <div role="listitem" key={place.id} className="flex">
                <PlaceLink place={place} />
              </div>
            ))}
          </div>
        </FoldCard>
      ))}
      <FoldCard
        id="places-notes"
        icon={Building2}
        heading="この一覧の作り方"
        gist="載せている場所と、絵の元"
      >
        <p className="text-sm leading-relaxed">
          <Phrased text="議案に場所が書かれていて、地図と空からの写真で確かめられたものだけです。建物を1つに決められるものは青く塗り、道や橋、建て替える所、建物を決めきれない所は青い輪で囲みました。長い道路や港の工事と、場所がはっきりしないものは載せていません。" />
        </p>
        <p className="text-sm leading-relaxed">
          <Phrased text="絵は、おもに2020年に測った形です。そのあとに建ったり、なくなったりした建物は、いまとちがいます。" />
        </p>
        <PlaceCredits />
      </FoldCard>
    </div>
  );
}

function PlaceLink({ place }: { place: Place }) {
  const { short } = SHAPES[place.shape];
  return (
    <Link
      href={routes.placeOfBill(latestBillOf(place))}
      className={`flex w-full flex-col overflow-hidden rounded-xl ${PRESS_CLASS}`}
    >
      {/* 建物の名前はすぐ下にあるので、絵は読み上げない */}
      <Image
        src={`/places/${place.id}-small.webp`}
        alt=""
        width={480}
        height={320}
        unoptimized
        className="aspect-3/2 w-full object-cover"
      />
      <span className="flex flex-col gap-0.5 px-2.5 py-2">
        <span className="font-bold leading-snug">
          <Phrased text={place.name} />
        </span>
        <span className="text-sm">{place.ward}</span>
        {short && (
          <span className="text-sm">
            <Phrased text={short} />
          </span>
        )}
      </span>
    </Link>
  );
}
