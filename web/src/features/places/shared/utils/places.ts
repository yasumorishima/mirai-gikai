/** 議案の場所を立体で見られる所。形と写真は web/public/places/<id>.json・.jpg */
export type Place = {
  id: string;
  /** その場所の契約の議案（変更の報告は、ほかの工事とまとめたページなので入れない） */
  billIds: readonly string[];
  name: string;
  /** 絵の中で、青い建物に付ける札 */
  label: string;
  /** どんな所か（絵が見えなくても分かるように、文でも書く） */
  around: string;
  /** 絵と、いまの建物とのちがい */
  note: string;
  /** 初めに見る向き（度。0 は南から北を見る。増やすと東へ回る） */
  yaw: number;
};

const REPAIRED = "絵は、おもに2020年に測った形です。";
const REBUILT =
  "絵は、おもに2020年に測った、建て替える前の形です。新しい建物の形は入っていません。";

/** 議案に書かれた住所を地図と空からの写真で見て、1 か所ずつ建物を確かめたもの */
export const PLACES: readonly Place[] = [
  {
    id: "marine",
    billIds: ["50f58704-5764-5fad-a8e0-3e163fe9e4cc"],
    name: "横浜マリンタワー",
    label: "横浜マリンタワー",
    around: "中区山下町。山下公園と道をはさんだ、ビルの多い所です。",
    note: REPAIRED,
    yaw: 34,
  },
  {
    id: "museum",
    billIds: [
      "e37b1ee1-2924-5bfb-ac26-ae1ec6a7bdd9",
      "c0afd900-41d6-5d8c-9509-d71eae0f6b1b",
      "c11c8145-81c6-5e8f-a864-0fdf00398075",
    ],
    name: "横浜美術館",
    label: "横浜美術館",
    around: "西区みなとみらい三丁目。高いビルが近くにある、広い敷地です。",
    note: REPAIRED,
    yaw: 34,
  },
  {
    id: "kaiko",
    billIds: ["b8f02ed1-f74b-5e15-b039-7a848826054f"],
    name: "開港記念会館",
    label: "開港記念会館",
    around: "中区本町一丁目。県庁の近くの、ビルにかこまれた交差点の角です。",
    note: REPAIRED,
    yaw: 129,
  },
  {
    id: "kikuna",
    billIds: ["f6915ad7-5726-5e35-ac05-b88c345978a8"],
    name: "菊名小学校",
    label: "建て替える前の学校",
    around: "港北区菊名五丁目。菊名駅の北東の、家が多い所です。",
    note: REBUILT,
    yaw: 34,
  },
  {
    id: "toyooka",
    billIds: ["80af2b9f-e8dd-5450-918a-f7a8995b1457"],
    name: "豊岡町の複合施設",
    label: "建て替える前の学校",
    around: "鶴見区豊岡町。鶴見駅の北の、家やマンションが多い所です。",
    note: REBUILT,
    yaw: 34,
  },
];

export const findPlace = (billId: string): Place | null =>
  PLACES.find((place) => place.billIds.includes(billId)) ?? null;
