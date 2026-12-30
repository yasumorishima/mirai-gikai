import { Box } from "lucide-react";
import { FoldCard } from "@/components/fold-card";
import Link from "@/components/link";
import { PRESS_CLASS } from "@/components/press-style";
import { routes } from "@/lib/routes";
import { latestBillOf, PLACES, type Place } from "../../shared/utils/places";
import { getPlaceBills } from "../loaders/get-place-bills";
import { getPlaceTiming } from "../utils/city-parts";
import { PlaceCard } from "./place-card";

/** 初めから見せる場所の数 */
const FIRST = 2;

/** その区の、立体で見られる場所。期限がこれからの所を先に並べる */
export async function WardPlaces({ ward }: { ward: string }) {
  const own = PLACES.filter((p) => p.ward === ward)
    .map((place) => ({
      place,
      isPast: getPlaceTiming(place).timing !== "ahead",
    }))
    .sort((a, b) => Number(a.isPast) - Number(b.isPast))
    .map(({ place }) => place);
  const bills = await getPlaceBills(own.map(latestBillOf));
  const cards = (places: readonly Place[]) => (
    // <li> だと、ふりがなが中身を書き換えて Link が効かなくなる
    <div
      role="list"
      className="grid grid-cols-2 gap-2 large-font:max-[499px]:grid-cols-1 big-text:grid-cols-1"
    >
      {places.map((place) => (
        <div role="listitem" key={place.id} className="flex">
          <PlaceCard place={place} bill={bills.get(latestBillOf(place))} />
        </div>
      ))}
    </div>
  );
  return (
    <>
      <Link
        href={routes.city3d({ ward })}
        className={`flex min-h-12 items-center justify-center gap-2 rounded-3xl px-4 py-2 text-base font-bold print:hidden ${PRESS_CLASS}`}
      >
        <Box className="size-5 shrink-0 text-primary-accent" aria-hidden />
        <span className="min-w-0">
          <span className="inline-block">{`${ward}を`}</span>
          <span className="inline-block">立体で動かして見る</span>
        </span>
      </Link>
      {cards(own.slice(0, FIRST))}
      {own.length > FIRST && (
        <FoldCard
          id="ward-places-more"
          level={3}
          heading="ほかの場所"
          gist={`${own.length - FIRST}か所`}
        >
          {cards(own.slice(FIRST))}
        </FoldCard>
      )}
    </>
  );
}
