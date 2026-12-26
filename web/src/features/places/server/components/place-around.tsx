import { Box } from "lucide-react";
import { FoldCard } from "@/components/fold-card";
import { TextLink } from "@/components/text-link";
import { Phrased } from "@/lib/phrase/phrased";
import { PLACE_ANCHOR, routes } from "@/lib/routes";
import { PlaceView3d } from "../../client/components/place-view-3d";
import { type Place, SHAPES } from "../../shared/utils/places";
import { PlaceCredits } from "./place-credits";

/** 議案の場所を、まわりごと立体で見る欄（開くまで、形も写真も読み込まない） */
export function PlaceAround({ place }: { place: Place }) {
  const { id, name, label, yaw, distance } = place;
  return (
    <FoldCard
      id={PLACE_ANCHOR}
      icon={Box}
      heading="まわりを、立体で見る"
      gist={name}
    >
      <p className="text-base">
        <Phrased text={place.around} />
      </p>
      <PlaceView3d place={{ id, name, label, yaw, distance }} />
      <p className="text-base print:hidden">
        <Phrased text={`${SHAPES[place.shape].blue}横になぞっても回せます。`} />
      </p>
      <p className="text-sm">
        <Phrased
          text={`${SHAPES[place.shape].note}地面の写真とは時期がちがい、いまとちがう所もあります。土地の高い・低いは入れていません。`}
        />
      </p>
      <PlaceCredits />
      <TextLink href={routes.places()}>ほかの建物も立体で見る</TextLink>
    </FoldCard>
  );
}
