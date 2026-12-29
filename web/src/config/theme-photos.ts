/**
 * テーマのイメージの絵（議案に写真が無く、種別の絵も無い議案＝条例など、に出す）
 *
 * どれもこのサイトで描いた線画（トップの港の景色と同じ描き方）で、1 つのテーマに 1 枚。
 * 前は 1 テーマに写真と絵を 3 枚用意して議案ごとに回していたが、議案の中身と合わない絵
 * （補正予算に水道の蛇口など）が出て分かりにくかったので、テーマが一目で分かる 1 枚にした。
 * 契約・予算・決算などは、種別の絵（bill-kind-images.ts）を先に出す。
 * 福祉・医療の絵は、赤十字の印（法律で使い方が決まっている）と紛れないよう、十字ではなくハートにしている。
 */

export type ThemePhoto = {
  /** テーマの名前（tags.json の name と同じ） */
  theme: string;
  /** public の下のファイルの場所 */
  src: string;
  /** 描いたもの（出典のページに書く） */
  description: string;
};

/** テーマごとの絵（どのテーマのものを出すかは議案のテーマの並びで決まる・getThemePhoto） */
export const THEME_PHOTOS: readonly ThemePhoto[] = [
  {
    theme: "港・経済",
    src: "/images/themes/port-3.webp",
    description: "コンテナ船とクレーンの絵",
  },
  {
    theme: "まちづくり・道路",
    src: "/images/themes/town-3.webp",
    description: "街並みと信号の絵",
  },
  {
    theme: "環境・ごみ・公園",
    src: "/images/themes/park-4.webp",
    description: "ごみの収集車と分別の箱の絵",
  },
  {
    theme: "文化・スポーツ",
    src: "/images/themes/culture-3.webp",
    description: "競技場とボールの絵",
  },
  {
    theme: "子育て・教育",
    src: "/images/themes/kids-3.webp",
    description: "学校の校舎の絵",
  },
  {
    theme: "市役所・市会のしくみ",
    src: "/images/themes/cityhall-2.webp",
    description: "役所の建物の絵",
  },
  {
    theme: "交通",
    src: "/images/themes/transport-2.webp",
    description: "電車とバスの絵",
  },
  {
    theme: "防災・防犯",
    src: "/images/themes/safety-2.webp",
    description: "消防車と家の絵",
  },
  {
    theme: "福祉・医療",
    src: "/images/themes/welfare-2.webp",
    description: "病院の建物の絵",
  },
  {
    theme: "予算・税・料金",
    src: "/images/themes/budget-2.webp",
    description: "お金と電卓の絵",
  },
];
