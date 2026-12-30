import { ChevronRight } from "lucide-react";
import Link from "@/components/link";
import { PRESS_CLASS } from "@/components/press-style";
import { routes } from "@/lib/routes";
import { TimingMark } from "../../shared/components/timing-mark";
import { describeTiming } from "../../shared/utils/place-timing";
import { latestBillOf, type Place } from "../../shared/utils/places";
import type { PlaceBill } from "../loaders/get-place-bills";
import { getPlaceTiming } from "../utils/city-parts";

/** 市の全体の立体で場所を押したとき、絵の下の端に出す、その場所の議案 */
export function PlaceBar({
  place,
  bill,
}: {
  place: Place;
  bill: PlaceBill | undefined;
}) {
  const timing = getPlaceTiming(place);
  const others = place.billIds.length - 1;
  return (
    // 「詳しく」で題が変わったら、リンクごと作り直す（ふりがなが <a> の中を書き換えるため）
    <Link
      key={bill?.title}
      href={routes.placeOfBill(latestBillOf(place))}
      className={`flex items-center gap-2 rounded-xl px-4 py-2 ${PRESS_CLASS}`}
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-sm">
          {`${place.name}の議案${others > 0 ? `（ほか${others}件）` : ""}`}
        </span>
        {bill && (
          <span data-difficulty-content className="text-base font-bold">
            {bill.title}
          </span>
        )}
        <span className="flex items-center gap-1.5 text-sm">
          <TimingMark timing={timing.timing} />
          <span>{describeTiming(timing)}</span>
        </span>
      </span>
      <ChevronRight
        className="size-5 shrink-0 text-primary-accent"
        aria-hidden
      />
    </Link>
  );
}
