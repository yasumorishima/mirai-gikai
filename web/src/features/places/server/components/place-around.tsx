import { Box } from "lucide-react";
import { FoldCard } from "@/components/fold-card";
import { TextLink } from "@/components/text-link";
import { BillLinkRow } from "@/features/bills/server/components/bill-link-row";
import { Phrased } from "@/lib/phrase/phrased";
import { PLACE_ANCHOR, routes } from "@/lib/routes";
import { PlaceView3d } from "../../client/components/place-view-3d";
import { type Place, SHAPES } from "../../shared/utils/places";
import { getPlaceBills } from "../loaders/get-place-bills";
import { PlaceCredits } from "./place-credits";

/** 議案の場所を、まわりごと立体で見る欄（開くまで、形も写真も読み込まない） */
export async function PlaceAround({
  place,
  bill,
}: {
  place: Place;
  /** いま見ている議案 */
  bill: { id: string; title: string };
}) {
  const { id, name, label, yaw, distance } = place;
  // 新しい議案から並べる
  const otherIds = place.billIds.filter((b) => b !== bill.id).reverse();
  const bills = await getPlaceBills(otherIds);
  const others = otherIds.flatMap((b) => {
    const other = bills.get(b);
    return other ? [other] : [];
  });
  return (
    <FoldCard
      id={PLACE_ANCHOR}
      icon={Box}
      heading="まわりを、立体で見る"
      gist={name}
    >
      {/* 一覧から来ると、上の題名を見ないままここが開く */}
      <div className="flex flex-col gap-1 rounded-xl bg-mirai-surface-grouped px-3 py-2.5">
        <span className="text-sm">いま見ている議案</span>
        <span
          key={bill.title}
          data-difficulty-content
          className="font-bold leading-snug"
        >
          <Phrased text={bill.title} />
        </span>
      </div>
      <p className="text-base">
        <Phrased text={place.around} />
      </p>
      <PlaceView3d
        place={{ id, name, label, yaw, distance }}
        hint={
          <p className="text-base print:hidden">
            <Phrased
              text={`${SHAPES[place.shape].blue}横になぞると回り、絵を押すと、横浜市の全体の立体へ行きます。`}
            />
          </p>
        }
      />
      <p className="text-sm">
        <Phrased
          text={`${SHAPES[place.shape].note}地面の写真とは時期がちがい、いまとちがう所もあります。土地の高い・低いは入れていません。`}
        />
      </p>
      {others.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="text-base font-bold">{`この場所の、ほかの議案${others.length}件`}</h3>
          <div role="list" className="flex flex-col gap-2">
            {others.map((other) => (
              <BillLinkRow
                // 「詳しく」で題が変わったら作り直す（ふりがなが <a> の中を書き換えるため）
                key={`${other.id}:${other.title}`}
                bill={other}
                meta={[other.sessionName, other.bill_number]
                  .filter(Boolean)
                  .join("・")}
              />
            ))}
          </div>
        </div>
      )}
      <PlaceCredits />
      <TextLink href={routes.placeOnMap(id)}>ほかの場所も立体で見る</TextLink>
    </FoldCard>
  );
}
