import Image from "next/image";
import Link from "next/link";
import { PRESS_CLASS } from "@/components/press-style";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import { latestBillOf, type Place, SHAPES } from "../../shared/utils/places";
import type { PlaceBill } from "../loaders/get-place-bills";

/** 立体で見られる 1 か所。何の議案かを書き、押すと、その議案の立体の欄へ行く */
export function PlaceCard({
  place,
  bill,
}: {
  place: Place;
  /** いちばん新しい議案（読めなかったときは無し） */
  bill: PlaceBill | undefined;
}) {
  const { short } = SHAPES[place.shape];
  const others = place.billIds.length - 1;
  return (
    // 「詳しく」で題が変わったら、リンクごと作り直す（ふりがなが <a> の中を書き換えるため）
    <Link
      key={bill?.title}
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
        {bill && (
          <span className="mt-1 flex flex-col gap-0.5 border-t border-mirai-panel pt-1.5 text-sm">
            <span className="font-bold text-primary-accent">
              {others > 0 ? `議案（ほか${others}件）` : "議案"}
            </span>
            <span data-difficulty-content className="leading-snug">
              <Phrased text={bill.title} />
            </span>
            <span className="text-xs">
              <Phrased text={bill.sessionName} />
            </span>
          </span>
        )}
      </span>
    </Link>
  );
}
