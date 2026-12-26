const LINK_CLASS = "font-bold text-primary-accent underline underline-offset-4";

/** 立体の絵の出典（絵を出すページには必ず添える） */
export function PlaceCredits() {
  return (
    <>
      <div className="text-sm leading-relaxed">
        建物：
        <a
          href="https://www.geospatial.jp/ckan/dataset/plateau-14100-yokohama-shi-2024"
          target="_blank"
          rel="noopener noreferrer"
          className={LINK_CLASS}
        >
          3D都市モデル（横浜市・2024年度）
          <span className="sr-only">（新しいタブで開きます）</span>
        </a>
        （国土交通省 PLATEAU、
        <a
          href="https://creativecommons.org/licenses/by/4.0/deed.ja"
          target="_blank"
          rel="noopener noreferrer"
          className={LINK_CLASS}
        >
          CC BY 4.0
          <span className="sr-only">（新しいタブで開きます）</span>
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
          <span className="sr-only">（新しいタブで開きます）</span>
        </a>
        （国土地理院）を加工して作成
      </div>
      <div className="text-sm leading-relaxed">
        区の境目：
        <a
          href="https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2024.html"
          target="_blank"
          rel="noopener noreferrer"
          className={LINK_CLASS}
        >
          国土数値情報（行政区域データ）
          <span className="sr-only">（新しいタブで開きます）</span>
        </a>
        （国土交通省、CC BY 4.0）を加工して作成
      </div>
    </>
  );
}
