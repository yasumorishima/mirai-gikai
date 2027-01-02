import { Box } from "lucide-react";
import { FoldCard } from "@/components/fold-card";
import { JumpBackLink } from "@/components/jump-back-link";
import { NoScriptNote } from "@/components/no-script-note";
import { TextLink } from "@/components/text-link";
import { UntilMidnight } from "@/components/until-midnight";
import { BillLinkRow } from "@/features/bills/server/components/bill-link-row";
import { BILL_TOP_ID } from "@/features/bills/shared/utils/bill-sections";
import { Phrased } from "@/lib/phrase/phrased";
import { PLACE_ANCHOR, routes } from "@/lib/routes";
import { CityView3d } from "../../client/components/city-view-3d";
import { TimingMark } from "../../shared/components/timing-mark";
import { describeTiming } from "../../shared/utils/place-timing";
import { PLACES, type Place, SHAPES } from "../../shared/utils/places";
import { getPlaceBills } from "../loaders/get-place-bills";
import { getCityWards, getPlaceTiming, toCityPlace } from "../utils/city-parts";
import { PlaceCredits } from "./place-credits";

/** 議案の場所を、まわりごと立体で見る欄（開くまで、形も写真も読み込まない） */
export async function PlaceAround({
  place,
  bill,
}: {
  place: Place;
  /** いま見ている議案 */
  bill: { id: string; title: string; summary?: string | null };
}) {
  const { id, name } = place;
  const timing = getPlaceTiming(place);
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
      level={3}
      size="lg"
    >
      {/* 地図の印の色と期限の一行は、今日の日付で変わる */}
      <UntilMidnight />
      {/* 一覧や地図から来ると、上の題名と要約を見ないままここが開く */}
      <div className="flex flex-col gap-1.5 rounded-xl bg-mirai-surface-grouped px-3 py-2.5">
        <span className="text-sm">いま見ている議案</span>
        <span
          key={bill.title}
          data-difficulty-content
          className="font-bold leading-snug"
        >
          <Phrased text={bill.title} />
        </span>
        {bill.summary && (
          <span
            key={bill.summary}
            data-difficulty-content
            className="text-base leading-relaxed"
          >
            <Phrased text={bill.summary} />
          </span>
        )}
        <JumpBackLink targetId={BILL_TOP_ID}>この議案の説明を読む</JumpBackLink>
      </div>
      <NoScriptNote>
        このブラウザでは JavaScript が止まっているため、立体の絵は出せません。
      </NoScriptNote>
      <CityView3d
        // 印からほかの議案へ移ったら、その場所から始め直す
        key={place.id}
        home={place.id}
        wards={getCityWards()}
        places={PLACES.map((p) =>
          p.id === place.id
            ? { ...toCityPlace(p), name: p.label }
            : toCityPlace(p)
        )}
        hint={
          <p className="text-base">
            <Phrased
              text={`${SHAPES[place.shape].subject}2本の指で縮めるか「市の全体」を押すと、横浜市の全体が見えます。右上の「北」を押すと回ります。`}
            />
          </p>
        }
      />
      <div className="flex items-center gap-2 text-base">
        <TimingMark timing={timing.timing} />
        <span>
          <Phrased text={describeTiming(timing)} />
        </span>
      </div>
      <p className="text-base">
        <Phrased text={place.around} />
      </p>
      <p className="text-sm">
        <Phrased
          text={`${SHAPES[place.shape].note}地面の写真とは時期がちがい、いまとちがう所もあります。遠くの建物は箱の形で、離れて見るときは高さを実際より大きく描いています。`}
        />
      </p>
      {others.length > 0 && (
        <div className="flex flex-col gap-2">
          <h4 className="text-base font-bold">{`この場所の、ほかの議案${others.length}件`}</h4>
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
