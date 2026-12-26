import { Box } from "lucide-react";
import { FoldCard } from "@/components/fold-card";
import { Phrased } from "@/lib/phrase/phrased";
import { PlaceView3d } from "../../client/components/place-view-3d";
import type { Place } from "../../shared/utils/places";

const LINK_CLASS = "font-bold text-primary-accent underline underline-offset-4";

/** 議案の場所を、まわりごと立体で見る欄（開くまで、形も写真も読み込まない） */
export function PlaceAround({ place }: { place: Place }) {
  const { id, name, label, yaw } = place;
  return (
    <FoldCard
      id="place-around"
      icon={Box}
      heading="まわりを、立体で見る"
      gist={name}
    >
      <p className="text-base">
        <Phrased text={place.around} />
      </p>
      <PlaceView3d place={{ id, name, label, yaw }} />
      <p className="text-base print:hidden">
        <Phrased text="青い建物が、この議案の場所です。横になぞっても回せます。" />
      </p>
      <p className="text-sm">
        <Phrased
          text={`${place.note}いまとちがう所があります。土地の高い・低いは入れていません。`}
        />
      </p>
      <div className="text-sm leading-relaxed">
        建物：
        <a
          href="https://www.geospatial.jp/ckan/dataset/plateau-14100-yokohama-shi-2024"
          target="_blank"
          rel="noopener noreferrer"
          className={LINK_CLASS}
        >
          3D都市モデル（横浜市・2024年度）
        </a>
        （国土交通省 PLATEAU、
        <a
          href="https://creativecommons.org/licenses/by/4.0/deed.ja"
          target="_blank"
          rel="noopener noreferrer"
          className={LINK_CLASS}
        >
          CC BY 4.0
        </a>
        ）を加工して作成
      </div>
      <div className="text-sm leading-relaxed">
        地面の写真：
        <a
          href="https://maps.gsi.go.jp/development/ichiran.html"
          target="_blank"
          rel="noopener noreferrer"
          className={LINK_CLASS}
        >
          地理院タイル（全国最新写真）
        </a>
        （国土地理院）を加工して作成
      </div>
    </FoldCard>
  );
}
