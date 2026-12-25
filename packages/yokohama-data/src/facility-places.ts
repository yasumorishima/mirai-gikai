/**
 * 市の施設（指定管理者の議案に出てくる名前）の、区と、1 年の利用者数・市が払った管理費。
 * 議案の表の「所在地」は、施設ではなく団体の住所なので、区には使えない。
 *
 * もとは市のオープンデータ（CC BY）で、使う列だけを写してある。
 * - city-buildings.json：「公共建築物の施設情報」。毎年 4 月ごろに新しい年度の表が出る
 * - city-parks.json：「横浜市都市公園一覧表」の公園の名前と区
 */
export type CityBuilding = {
  name: string;
  ward: string;
  /** 利用者数の数え方（「総利用者数」「入館者数」など） */
  usersOf: string | null;
  /** 0 は、休館か、開く前 */
  users: number | null;
  /** 市が払った指定管理費・委託料など（千円） */
  costK: number | null;
  /** その年は、市が自分で運営していたか（お金の列が、人件費と運営費になる） */
  direct: boolean;
};

export type FacilityPlace = {
  /** 市の外にあるものは「市外」。いくつもの区に散らばっていて、決められないものは空 */
  wards: string[];
  users: number | null;
  costK: number | null;
};

/** 市の表に名前が無いか、書き方がちがう施設。場所を確かめて書いたもの */
const WARDS_BY_HAND: Record<string, string[]> = {
  ラポール上大岡: ["港南区"],
  横浜ラポール: ["港北区"],
  メモリアルグリーン: ["戸塚区"],
  新吉田ふれあい公園: ["港北区"],
  舞岡しぜん墓園: ["戸塚区"],
  東部斎場: ["鶴見区"],
  八景島: ["金沢区"],
  大さん橋: ["中区"],
  臨港パーク関連施設: ["西区"],
  海づり関連施設: ["鶴見区", "中区", "磯子区"],
  日本丸メモリアルパーク: ["西区"],
  横浜にぎわい座: ["中区"],
  横浜自然観察の森: ["栄区"],
  横浜市民ギャラリー: ["西区"],
  救急医療センター: ["中区"],
  "横浜市立脳卒中・神経脊椎センター介護老人保健施設": ["磯子区"],
  横浜都市発展記念館: ["中区"],
  横浜ユーラシア文化館: ["中区"],
  横浜市立よこはま動物園: ["旭区"],
  横浜市立野毛山動物園: ["西区"],
  横浜市立金沢動物園: ["金沢区"],
  児童遊園地: ["保土ケ谷区"],
  たかたコミュニティハウス: ["港北区"],
  南本宿公園コミュニティハウス: ["旭区"],
  都岡小コミュニティハウス: ["旭区"],
  庄戸コミュニティハウス: ["栄区"],
  市庁舎駐車場: ["中区"],
  ポートサイド地下駐車場: ["神奈川区"],
  伊勢佐木長者町地下駐車場: ["中区"],
  日本大通り地下駐車場: ["中区"],
  馬車道地下駐車場: ["中区"],
  福富町西公園地下駐車場: ["中区"],
  山下町地下駐車場: ["中区"],
  // 市内のふ頭などに散らばっている
  物流等関連施設: [],
  港湾厚生関連施設: [],
};

/** 議案と市の建物の表で、名前がちがう施設 */
const BUILDING_NAMES: Record<string, string> = {
  ラポール上大岡: "障害者スポーツ文化センターラポール上大岡",
  横浜ラポール: "障害者スポーツ文化センター横浜ラポール",
  横浜にぎわい座: "芸能センター（横浜にぎわい座）",
  メモリアルグリーン: "横浜市営墓地 メモリアルグリーン",
  横浜市民ギャラリー: "横浜市民ギャラリー（旧いせやま会館）",
  大さん橋: "大さん橋客船ターミナル",
};

/** 公園のうち「文化体験施設に限る」とある所の、市の建物の表での名前 */
const PARK_HOUSES: Record<string, string> = {
  みその公園: "農村生活館 みその公園「横溝屋敷」",
  "大塚・歳勝土遺跡公園": "大塚・歳勝土遺跡公園 都筑民家園",
  天王森泉公園: "天王森泉公園",
  本郷ふじやま公園: "本郷ふじやま公園 古民家",
  根岸なつかし公園: "根岸なつかし公園 古民家",
  長屋門公園: "長屋門公園 古民家",
};

/** 「甲公園（プールに限る。）」の条件と、市の建物の表での名前の続き */
const PART_ROWS: readonly [RegExp, string][] = [
  [/こどもログハウスに限る/, "こどもログハウス"],
  [/プールに限る/, "屋外プール"],
  [/弓道場に限る/, "弓道場"],
];

/**
 * その施設を使った人の数か。部屋の数・相談や火葬の件数・月ごとの平均と、
 * 泊まった人だけ・会議室だけのように、施設の一部の数は使わない
 */
const isPeople = (usersOf: string): boolean =>
  /利用者|入館者|入場者|入場人数|来島者/.test(usersOf) &&
  !/平均|件数|相談室|会議室|宿泊/.test(usersOf);

/**
 * 市が払った管理費として出せるか。市が自分で運営していた年は、いまの相手に
 * 払った額ではない。休館や開く前の年は、ふだんの額ではない。入って暮らす・
 * 通う福祉の施設（数え方が月ごとの平均・通所者数）は、市が別に払うお金が多い
 */
const hasPlainCost = ({ direct, users, usersOf }: CityBuilding): boolean =>
  !direct && users !== 0 && !/平均|通所/.test(usersOf ?? "");

/** 「甲、乙（丙及び丁に限る。）及び戊」を、1 つずつの施設に分ける（かっこの中では分けない） */
const splitParts = (name: string): string[] =>
  name.split(/(?:、|及び)(?![^（]*）)/);

/** 市の表と同じ書き方にする（「横浜市」を除く。「横浜市民」「横浜市立」は残す） */
export const placeKey = (name: string): string =>
  name
    .normalize("NFKC")
    .replace(/\s/g, "")
    .replaceAll("ヶ", "ケ")
    .replace(/横浜市(?!民ギャラリー|立(?!場))/g, "")
    .replaceAll("(", "（")
    .replaceAll(")", "）");

export type CityLists = {
  buildings: readonly CityBuilding[];
  parks: Readonly<Record<string, readonly string[]>>;
  /** 市の区。市の並びの順 */
  wards: readonly string[];
};

/** その施設（まとまりの中の 1 つ）の、市の建物の表の行 */
function findBuilding(part: string, lists: CityLists): CityBuilding | null {
  const key = placeKey(part.replace(/（.*）$/, ""));
  const condition = /（.*）$/.exec(part)?.[0];
  if (condition?.includes("文化体験施設に限る")) {
    return (
      lists.buildings.find(
        (b) => placeKey(b.name) === placeKey(PARK_HOUSES[key] ?? "")
      ) ?? null
    );
  }
  if (condition) {
    const tail = PART_ROWS.find(([test]) => test.test(condition))?.[1];
    return (
      (tail &&
        lists.buildings.find((b) =>
          placeKey(b.name).startsWith(`${key}${tail}`)
        )) ||
      null
    );
  }
  return (
    lists.buildings.find(
      (b) => placeKey(b.name) === placeKey(BUILDING_NAMES[key] ?? key)
    ) ??
    // 「旭区民文化センター サンハート」のように、愛称が付いている
    (/文化センター$/.test(key)
      ? lists.buildings.find((b) => placeKey(b.name).startsWith(key))
      : undefined) ??
    null
  );
}

function findPartWards(part: string, lists: CityLists): string[] | null {
  const key = placeKey(part.replace(/（.*）$/, ""));
  const byHand = WARDS_BY_HAND[key];
  if (byHand) return byHand;
  const building = findBuilding(part, lists);
  if (building) return [building.ward];
  const park = lists.parks[key];
  if (park) return [...park];
  // 「旭区内に存する市営住宅」「緑区総合庁舎駐車場」。長い名前から見る（「港南区」を「南区」としない）
  const names = [...lists.wards].sort((a, b) => b.length - a.length).join("|");
  const inName = key.match(new RegExp(names, "g"));
  return inName ? [...inName] : null;
}

/** 施設の区と数字。区が分からなければ null */
export function placeFacility(
  facility: string,
  lists: CityLists
): FacilityPlace | null {
  // 「鶴見区及び神奈川区内に存する市営住宅」は、分けると区だけの名前になる
  const parts = facility.includes("内に存する")
    ? [facility]
    : splitParts(facility);
  const wards = parts.map((part) => findPartWards(part, lists));
  if (wards.some((w) => w === null)) return null;
  const found = new Set(wards.flatMap((w) => w ?? []));
  const rows = parts.flatMap((part) => findBuilding(part, lists) ?? []);
  // まとめてまかせる施設に、全部を合わせた同じ数が書いてあることがある
  const distinct =
    new Set(rows.map((r) => `${r.users}:${r.costK}`)).size === rows.length;
  const full = rows.length === parts.length && distinct;
  const sum = (pick: (row: CityBuilding) => number | null): number | null => {
    const values = rows.map(pick);
    return full && values.every((v) => v !== null)
      ? values.reduce<number>((total, v) => total + (v ?? 0), 0)
      : null;
  };
  return {
    wards: [...lists.wards, "市外"].filter((w) => found.has(w)),
    users: sum((r) =>
      r.users && r.usersOf && isPeople(r.usersOf) ? r.users : null
    ),
    costK: sum((r) => (hasPlainCost(r) ? r.costK : null)),
  };
}

/** 施設の名前の順に、区と数字をまとめる。区の分からない施設は notes で知らせる */
export function buildPlaces(
  facilities: readonly string[],
  lists: CityLists
): { places: Record<string, FacilityPlace>; notes: string[] } {
  const places: Record<string, FacilityPlace> = {};
  const notes: string[] = [];
  for (const facility of [...new Set(facilities)].sort()) {
    const place = placeFacility(facility, lists);
    if (place) places[facility] = place;
    else notes.push(`区が分かりません: ${facility}`);
  }
  return { places, notes };
}
