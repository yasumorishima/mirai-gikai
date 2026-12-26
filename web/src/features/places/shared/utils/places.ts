export type PlaceKind = "school" | "civic" | "waste";

export type PlaceShapeState = "kept" | "rebuilt" | "extended";

export const PLACE_KINDS: readonly { kind: PlaceKind; label: string }[] = [
  { kind: "civic", label: "区役所・文化施設など" },
  { kind: "school", label: "学校" },
  { kind: "waste", label: "ごみの工場" },
];

/** 議案の場所を立体で見られる所。形と写真は web/public/places/<id>.json・.jpg */
export type Place = {
  id: string;
  kind: PlaceKind;
  ward: string;
  /** その場所の契約を決める・変える議案、古い順（変更の報告は、ほかの工事とまとめたページなので入れない） */
  billIds: readonly string[];
  name: string;
  /** 絵の中で、青い建物に付ける札 */
  label: string;
  /** どんな所か（絵が見えなくても分かるように、文でも書く） */
  around: string;
  /** 絵と、いまの建物とのちがい */
  shape: PlaceShapeState;
  /** 初めに見る向き（度。0 は南から北を見る。増やすと東へ回る） */
  yaw: number;
  /** 初めの離れ方（m）。広い敷地で、はみ出すときだけ決める */
  distance?: number;
};

/** 絵の建物が、いまの建物とどうちがうか。short は一覧に、blue は絵の下に添える言葉 */
export const SHAPES: Record<
  PlaceShapeState,
  { short?: string; blue: string; note: string }
> = {
  kept: {
    blue: "青い建物が、この議案の場所です。",
    note: "絵は、おもに2020年に測った形です。",
  },
  rebuilt: {
    short: "建て替える前の形",
    blue: "青い建物が、この議案の場所にあった、建て替える前のものです。",
    note: "絵は、おもに2020年に測った、建て替える前の形です。新しい建物の形は入っていません。",
  },
  extended: {
    short: "建物を増やす前の形",
    blue: "青い建物は、増やす前からある校舎です。",
    note: "絵は、おもに2020年に測った、建物を増やす前の形です。新しい建物の形は入っていません。",
  },
};

/** 議案に書かれた住所を地図と空からの写真で見て、1 か所ずつ建物を確かめたもの */
export const PLACES: readonly Place[] = [
  {
    id: "marine",
    kind: "civic",
    ward: "中区",
    billIds: ["50f58704-5764-5fad-a8e0-3e163fe9e4cc"],
    name: "横浜マリンタワー",
    label: "横浜マリンタワー",
    around: "中区山下町。山下公園と道をはさんだ、ビルの多い所です。",
    shape: "kept",
    yaw: 34,
  },
  {
    id: "museum",
    kind: "civic",
    ward: "西区",
    billIds: [
      "e37b1ee1-2924-5bfb-ac26-ae1ec6a7bdd9",
      "c0afd900-41d6-5d8c-9509-d71eae0f6b1b",
      "c11c8145-81c6-5e8f-a864-0fdf00398075",
      "7b8ad26d-a36c-543f-a157-8fe1af1c7ca8",
    ],
    name: "横浜美術館",
    label: "横浜美術館",
    around: "西区みなとみらい三丁目。高いビルが近くにある、広い敷地です。",
    shape: "kept",
    yaw: 34,
  },
  {
    id: "kaiko",
    kind: "civic",
    ward: "中区",
    billIds: ["b8f02ed1-f74b-5e15-b039-7a848826054f"],
    name: "開港記念会館",
    label: "開港記念会館",
    around: "中区本町一丁目。県庁の近くの、ビルにかこまれた交差点の角です。",
    shape: "kept",
    yaw: 129,
  },
  {
    id: "kikuna",
    kind: "school",
    ward: "港北区",
    billIds: ["f6915ad7-5726-5e35-ac05-b88c345978a8"],
    name: "菊名小学校",
    label: "建て替える前の学校",
    around: "港北区菊名五丁目。菊名駅の北東の、家が多い所です。",
    shape: "rebuilt",
    yaw: 34,
  },
  {
    id: "toyooka",
    kind: "school",
    ward: "鶴見区",
    billIds: ["80af2b9f-e8dd-5450-918a-f7a8995b1457"],
    name: "豊岡町の複合施設",
    label: "建て替える前の学校",
    around: "鶴見区豊岡町。鶴見駅の北の、家やマンションが多い所です。",
    shape: "rebuilt",
    yaw: 34,
  },
  {
    id: "noh",
    kind: "civic",
    ward: "西区",
    billIds: ["4ba483ce-10d7-5ac0-ace7-945e675d4140"],
    name: "横浜能楽堂",
    label: "横浜能楽堂",
    around: "西区紅葉ケ丘。桜木町駅の北西の、公園のとなりです。",
    shape: "kept",
    yaw: 34,
  },
  {
    id: "west-sports",
    kind: "civic",
    ward: "西区",
    billIds: ["4a83ed9d-cde1-5366-aadf-22ce75c584eb"],
    name: "西スポーツセンター",
    label: "西スポーツセンター",
    around: "西区浅間町四丁目。大きな道と川の間の、家やビルが多い所です。",
    shape: "kept",
    yaw: 34,
  },
  {
    id: "mice",
    kind: "civic",
    ward: "西区",
    billIds: [
      "8aef32db-401c-5b6b-9be5-1c6814ae39b2",
      "0503d10a-7557-513b-9d62-ed08ef7f7ba3",
      "069469fc-5d04-5847-bf70-b302c48e3ea0",
      "34bd0e85-ecbd-5cf6-ba6f-1e24d910f6c7",
      "58a6b42c-22a0-5c4b-9d14-37e54184e709",
      "12bd49e6-8ea0-5b75-824a-5a4f7311aae4",
      "6579031b-af4c-5df0-a2ae-971d2cde4671",
      "f97ea8f6-f78c-52a0-91a1-d078d944a300",
      "6db9965a-4b1e-5487-bc93-7fa5c77f9d68",
    ],
    name: "みなとみらいの会議・展示施設",
    label: "会議・展示施設",
    around:
      "西区みなとみらい一丁目。海ぞいの公園のとなりの、ビルが多い所です。",
    shape: "kept",
    yaw: 34,
    distance: 400,
  },
  {
    id: "totsuka-office",
    kind: "civic",
    ward: "戸塚区",
    billIds: [
      "e90d1be1-2222-5037-8f2f-9d9ceb4dafcb",
      "37f7bedd-8c1f-5e03-b04a-8123c21662f2",
      "81cfa5cf-272a-5f31-bc78-1eea68e73d7d",
      "41f792a4-6e4d-542d-a775-a96cd3e36501",
    ],
    name: "戸塚区総合庁舎",
    label: "戸塚区総合庁舎",
    around: "戸塚区戸塚町。戸塚駅のすぐ西の、ビルが多い所です。",
    shape: "kept",
    yaw: 34,
  },
  {
    id: "seya-office",
    kind: "civic",
    ward: "瀬谷区",
    billIds: ["d7a8d9c0-521f-584d-8e60-8a6813851ccd"],
    name: "瀬谷区総合庁舎",
    label: "瀬谷区総合庁舎",
    around: "瀬谷区二ツ橋町。三ツ境駅の南西の、公園のとなりです。",
    shape: "kept",
    yaw: 34,
  },
  {
    id: "tsurumi-plant",
    kind: "waste",
    ward: "鶴見区",
    billIds: [
      "6833cf75-b680-5703-a1ee-ea5b3145761f",
      "49ac52a6-1e0f-5d10-99f3-22f7e3b665cd",
    ],
    name: "鶴見工場",
    label: "鶴見工場",
    around: "鶴見区末広町一丁目。海に面した、工場が多い所です。",
    shape: "kept",
    yaw: 34,
    distance: 420,
  },
  {
    id: "kanazawa-plant",
    kind: "waste",
    ward: "金沢区",
    billIds: [
      "8e0b9509-65cb-525c-b25c-4f384a7ce73c",
      "ffce0abe-fa61-5219-8448-c8f25f2a65fa",
    ],
    name: "金沢工場",
    label: "金沢工場",
    around: "金沢区幸浦二丁目。海に面した、工場が多い所です。",
    shape: "kept",
    yaw: 34,
    distance: 500,
  },
  {
    id: "science-high",
    kind: "school",
    ward: "鶴見区",
    billIds: ["8c7538ac-fcfa-5769-a7b9-6cbd5cfa90c3"],
    name: "横浜サイエンスフロンティア高校",
    label: "市立の高校",
    around: "鶴見区小野町。鶴見川のそばの、鶴見小野駅の北西です。",
    shape: "kept",
    yaw: 34,
  },
  {
    id: "yako",
    kind: "school",
    ward: "鶴見区",
    billIds: ["cdd09e4c-0289-5072-8eff-494462258465"],
    name: "矢向小学校",
    label: "建て替える前の学校",
    around: "鶴見区矢向三丁目。線路の近くの、家が多い所です。",
    shape: "rebuilt",
    yaw: 34,
  },
  {
    id: "sugeta",
    kind: "school",
    ward: "神奈川区",
    billIds: [
      "c4db22db-e9bf-5728-8cba-066254fdb8cc",
      "93352158-0f10-5709-9c24-f99120865d93",
    ],
    name: "菅田の丘小学校",
    label: "建て替える前の学校",
    around: "神奈川区菅田町。畑と家がある所です。",
    shape: "rebuilt",
    yaw: 34,
  },
  {
    id: "yoshihara",
    kind: "school",
    ward: "港南区",
    billIds: ["46eac132-e84f-5435-ba76-ac8c87608db5"],
    name: "吉原小学校",
    label: "建て替える前の学校",
    around: "港南区日野二丁目。港南中央駅の南西の、まわりより高い所です。",
    shape: "rebuilt",
    yaw: 34,
  },
  {
    id: "sakuraoka",
    kind: "school",
    ward: "港南区",
    billIds: ["f6da09ae-3573-527e-bfbb-e0af5e94dce5"],
    name: "桜岡小学校",
    label: "建て替える前の学校",
    around:
      "港南区大久保一丁目。上大岡駅の北西の、家やマンションが多い所です。",
    shape: "rebuilt",
    yaw: 34,
  },
  {
    id: "kamisugeta",
    kind: "school",
    ward: "保土ケ谷区",
    billIds: [
      "b9dedea0-2c9d-5303-9f6d-74ad6ce508d2",
      "a4866196-8570-54a6-91d2-a58bc2c89812",
    ],
    name: "上菅田笹の丘小学校",
    label: "建て替える前の学校",
    around: "保土ケ谷区上菅田町。西谷駅の北の、家が多い所です。",
    shape: "rebuilt",
    yaw: 34,
  },
  {
    id: "tsuoka",
    kind: "school",
    ward: "旭区",
    billIds: [
      "83d8b063-a7d9-5532-b2cf-ac54d58740cc",
      "f4e3ae36-614a-5ab9-bb32-baba49936852",
    ],
    name: "都岡小学校",
    label: "建て替える前の学校",
    around: "旭区都岡町。大きな道と川の近くです。",
    shape: "rebuilt",
    yaw: 34,
  },
  {
    id: "futamatagawa",
    kind: "school",
    ward: "旭区",
    billIds: [
      "5e309144-1f5b-5e39-878f-f315d02fde01",
      "f3f3cecc-3a75-503c-bc15-7a147f6552a7",
    ],
    name: "二俣川小学校",
    label: "建て替える前の学校",
    around: "旭区二俣川一丁目。二俣川駅の北西の、家やマンションが多い所です。",
    shape: "rebuilt",
    yaw: 34,
  },
  {
    id: "makigahara",
    kind: "school",
    ward: "旭区",
    billIds: [
      "270ae0ac-11ea-5fc4-8e6e-1a199e9e10d9",
      "92bdc9ce-0fd5-570c-867e-a26682054526",
      "32a7d4c2-bf98-5b0b-b8c1-953218ff5b40",
    ],
    name: "万騎が原小学校",
    label: "建て替える前の学校",
    around: "旭区大池町。南万騎が原駅の東の、林と家の間です。",
    shape: "rebuilt",
    yaw: 34,
  },
  {
    id: "imajuku",
    kind: "school",
    ward: "旭区",
    billIds: ["d403bb05-5284-5aac-b381-d525b5ac26d9"],
    name: "今宿小学校",
    label: "建て替える前の学校",
    around: "旭区今宿東町。となりに今宿中学校があります。",
    shape: "rebuilt",
    yaw: 34,
  },
  {
    id: "shiomidai",
    kind: "school",
    ward: "磯子区",
    billIds: ["40685ffa-5991-5300-9959-af807d345f1c"],
    name: "汐見台小学校",
    label: "建て替える前の学校",
    around: "磯子区汐見台三丁目。団地と病院の近くです。",
    shape: "rebuilt",
    yaw: 34,
    distance: 420,
  },
  {
    id: "nagatsuta",
    kind: "school",
    ward: "緑区",
    billIds: ["d719f386-4519-5509-9ae0-42c13ccc9618"],
    name: "長津田小学校",
    label: "増やす前の学校",
    around: "緑区長津田町。長津田駅の南西の、林の多い所です。",
    shape: "extended",
    yaw: 34,
  },
  {
    id: "tokaichiba",
    kind: "school",
    ward: "緑区",
    billIds: ["a0f51953-ca38-5084-97ff-151e2ab7c673"],
    name: "十日市場小学校",
    label: "十日市場小学校",
    around: "緑区十日市場町。十日市場駅の南の、団地の中です。",
    shape: "kept",
    yaw: 34,
  },
  {
    id: "enokigaoka",
    kind: "school",
    ward: "青葉区",
    billIds: [
      "251b913e-3fae-5002-b831-59c7e91442d4",
      "2793e12e-7604-5305-be38-1650c3953c3f",
    ],
    name: "榎が丘小学校",
    label: "建て替える前の学校",
    around: "青葉区榎が丘。青葉台駅の西の、線路の近くです。",
    shape: "rebuilt",
    yaw: 34,
  },
  {
    id: "tsutsujigaoka",
    kind: "school",
    ward: "青葉区",
    billIds: ["4c003330-4bba-5493-84ef-15f503f5db8f"],
    name: "つつじが丘小学校",
    label: "建て替える前の学校",
    around: "青葉区つつじが丘。青葉台駅の南の、家が多い所です。",
    shape: "rebuilt",
    yaw: 34,
  },
  {
    id: "katsuta",
    kind: "school",
    ward: "都筑区",
    billIds: [
      "74d39dfa-838f-5690-a7d1-d0b723dfbc1c",
      "559254a3-da16-58c7-95be-09ed2b2489cb",
    ],
    name: "勝田小学校",
    label: "建て替える前の学校",
    around: "都筑区勝田町。団地と家が多い所です。",
    shape: "rebuilt",
    yaw: 34,
  },
  {
    id: "totsuka-es",
    kind: "school",
    ward: "戸塚区",
    billIds: ["65d89dfa-d133-50eb-ad32-4a5965ebde03"],
    name: "戸塚小学校",
    label: "建て替える前の学校",
    around: "戸塚区戸塚町。戸塚駅の南西の、川のそばです。",
    shape: "rebuilt",
    yaw: 34,
    distance: 340,
  },
  {
    id: "hongo",
    kind: "school",
    ward: "栄区",
    billIds: ["4349d5e0-2bff-5628-8946-955e327d2098"],
    name: "本郷中学校",
    label: "建て替える前の学校",
    around: "栄区桂町。本郷台駅の南の、川のそばです。",
    shape: "rebuilt",
    yaw: 34,
  },
  {
    id: "ryokuen",
    kind: "school",
    ward: "泉区",
    billIds: [
      "0dc875c2-b466-58e1-8769-b99efdd095bb",
      "ca34b711-53d6-566d-afda-59d433dfc44b",
    ],
    name: "緑園義務教育学校",
    label: "増やす前の学校",
    around: "泉区緑園五丁目。緑園都市駅の北東の、ゴルフ場と家の間です。",
    shape: "extended",
    yaw: 34,
  },
  {
    id: "seya-es",
    kind: "school",
    ward: "瀬谷区",
    billIds: [
      "fac420c1-25c5-50f4-9ceb-88a5118aceaa",
      "bb6e601f-fe81-5e0a-94c7-d32a15736ebd",
    ],
    name: "瀬谷小学校",
    label: "建て替える前の学校",
    around: "瀬谷区相沢四丁目。瀬谷駅の北東の、家やビルが多い所です。",
    shape: "rebuilt",
    yaw: 34,
    distance: 360,
  },
];

export const findPlace = (billId: string): Place | null =>
  PLACES.find((place) => place.billIds.includes(billId)) ?? null;

/** 種類ごとに分けたもの。種類の中は、区の並び（wards の順）でそろえる */
export function groupPlaces(
  places: readonly Place[],
  wards: readonly string[]
) {
  return PLACE_KINDS.map(({ kind, label }) => ({
    kind,
    label,
    places: places
      .filter((p) => p.kind === kind)
      .sort((a, b) => wards.indexOf(a.ward) - wards.indexOf(b.ward)),
  })).filter((group) => group.places.length > 0);
}

/** その場所のいちばん新しい議案 */
export const latestBillOf = (place: Place): string =>
  place.billIds[place.billIds.length - 1];
