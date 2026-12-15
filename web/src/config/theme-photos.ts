/**
 * テーマのイメージ（議案に写真が無いときに、カードと議案ページに出す）
 *
 * 写真は横浜市西区「にしフォトギャラリー」と緑区「緑区フォトアーカイブ」のもの
 * （どちらも CC BY 4.0・営利の利用と改変も可）。切り抜き・縮小・撮影情報の削除をして
 * 使っているので、出典と加工した旨を「写真と絵の出典」のページ（routes.photoCredits）に書いている。
 * 人の顔が分かる写真・会社の看板が目立つ写真・寺社や政治の場面に見える写真は選ばない。
 * 写真のほかに、このサイトで描いた線画の絵（トップの港の景色と同じ描き方）を足して、
 * 1 つのテーマに 3 枚ずつ用意している。同じテーマの議案が並んでも同じ絵ばかりにならないよう、
 * 議案ごとにどれを出すかを変える（getThemePhoto）。
 * どれも議案の内容とは関係のないイメージ。
 * 福祉・医療の絵は、赤十字の印（法律で使い方が決まっている）と紛れないよう、十字ではなくハートにしている。
 */

export const PHOTO_SOURCES = {
  nishi: {
    name: "にしフォトギャラリー（横浜市西区）",
    url: "https://www.city.yokohama.lg.jp/nishi/kusei/tokei/opendata/20150708131523.html",
  },
  midori: {
    name: "横浜市緑区フォトアーカイブ",
    url: "https://www.city.yokohama.lg.jp/midori/shokai/photo/archive/archive.html",
  },
} as const;

export const PHOTO_LICENSE = {
  name: "クリエイティブ・コモンズ 表示 4.0 国際（CC BY 4.0）",
  url: "https://creativecommons.org/licenses/by/4.0/legalcode.ja",
} as const;

type ThemeImageBase = {
  /** テーマの名前（tags.json の name と同じ） */
  theme: string;
  /** public の下のファイルの場所 */
  src: string;
  /** 写っているもの・描いたもの（出典のページに書く） */
  description: string;
};

export type ThemePhoto =
  | (ThemeImageBase & {
      kind: "photo";
      source: keyof typeof PHOTO_SOURCES;
      /** 元の写真の題名（区のページの表記のとおり） */
      originalTitle: string;
      /** 元の写真が載っているページ */
      pageUrl: string;
    })
  | (ThemeImageBase & { kind: "illustration" });

const NISHI = "https://www.city.yokohama.lg.jp/nishi/kusei/tokei/opendata";
const MIDORI =
  "https://www.city.yokohama.lg.jp/midori/shokai/photo/archive/photocategory";

/** テーマごとの写真か絵（どのテーマのものを出すかは議案のテーマの並び、そのテーマの何枚目かは議案で決まる・getThemePhoto） */
export const THEME_PHOTOS: readonly ThemePhoto[] = [
  {
    kind: "photo",
    theme: "港・経済",
    src: "/images/themes/port.webp",
    source: "nishi",
    originalTitle: "みなとみらい21地区１",
    pageUrl: `${NISHI}/20150708132904.html`,
    description: "海から見たみなとみらい",
  },
  {
    kind: "illustration",
    theme: "港・経済",
    src: "/images/themes/port-2.webp",
    description: "コンテナ船とクレーンの絵",
  },
  {
    kind: "illustration",
    theme: "港・経済",
    src: "/images/themes/port-3.webp",
    description: "商店街の店先の絵",
  },
  {
    kind: "photo",
    theme: "まちづくり・道路",
    src: "/images/themes/town.webp",
    source: "nishi",
    originalTitle: "みなとみらい21地区３",
    pageUrl: `${NISHI}/20150708132904.html`,
    description: "みなとみらい21地区の街並み",
  },
  {
    kind: "illustration",
    theme: "まちづくり・道路",
    src: "/images/themes/town-2.webp",
    description: "街並みと信号の絵",
  },
  {
    kind: "illustration",
    theme: "まちづくり・道路",
    src: "/images/themes/town-3.webp",
    description: "橋の絵",
  },
  {
    kind: "photo",
    theme: "環境・ごみ・公園",
    src: "/images/themes/park.webp",
    source: "nishi",
    originalTitle: "グランモール公園",
    pageUrl: `${NISHI}/20150708133443.html`,
    description: "グランモール公園の紅葉",
  },
  {
    kind: "photo",
    theme: "環境・ごみ・公園",
    src: "/images/themes/park-2.webp",
    source: "nishi",
    originalTitle: "みなとみらい21地区２",
    pageUrl: `${NISHI}/20150708132904.html`,
    description: "みなとみらい21地区の並木道",
  },
  {
    kind: "illustration",
    theme: "環境・ごみ・公園",
    src: "/images/themes/park-3.webp",
    description: "ごみの収集車と分別の箱の絵",
  },
  {
    kind: "photo",
    theme: "文化・スポーツ",
    src: "/images/themes/culture.webp",
    source: "nishi",
    originalTitle: "横浜美術館",
    pageUrl: `${NISHI}/20150708133029.html`,
    description: "横浜美術館",
  },
  {
    kind: "illustration",
    theme: "文化・スポーツ",
    src: "/images/themes/culture-2.webp",
    description: "競技場とボールの絵",
  },
  {
    kind: "illustration",
    theme: "文化・スポーツ",
    src: "/images/themes/culture-3.webp",
    description: "本と音符の絵",
  },
  {
    kind: "photo",
    theme: "子育て・教育",
    src: "/images/themes/kids.webp",
    source: "midori",
    originalTitle: "森の台中ノ谷公園の遊具",
    pageUrl: `${MIDORI}/kouenshiminnomori.html`,
    description: "公園の遊具",
  },
  {
    kind: "illustration",
    theme: "子育て・教育",
    src: "/images/themes/kids-2.webp",
    description: "学校の校舎の絵",
  },
  {
    kind: "illustration",
    theme: "子育て・教育",
    src: "/images/themes/kids-3.webp",
    description: "かばんと鉛筆と積み木の絵",
  },
  {
    kind: "illustration",
    theme: "市役所・市会のしくみ",
    src: "/images/themes/cityhall.webp",
    description: "役所の建物の絵",
  },
  {
    kind: "illustration",
    theme: "市役所・市会のしくみ",
    src: "/images/themes/cityhall-2.webp",
    description: "書類と棚の絵",
  },
  {
    kind: "illustration",
    theme: "市役所・市会のしくみ",
    src: "/images/themes/cityhall-3.webp",
    description: "役所の窓口の絵",
  },
  {
    kind: "illustration",
    theme: "交通",
    src: "/images/themes/transport.webp",
    description: "電車とバスの絵",
  },
  {
    kind: "illustration",
    theme: "交通",
    src: "/images/themes/transport-2.webp",
    description: "船と桟橋の絵",
  },
  {
    kind: "illustration",
    theme: "交通",
    src: "/images/themes/transport-3.webp",
    description: "バスとバス停の絵",
  },
  {
    kind: "illustration",
    theme: "防災・防犯",
    src: "/images/themes/safety.webp",
    description: "消防車と家の絵",
  },
  {
    kind: "illustration",
    theme: "防災・防犯",
    src: "/images/themes/safety-2.webp",
    description: "防災のかばんと懐中電灯と水の絵",
  },
  {
    kind: "illustration",
    theme: "防災・防犯",
    src: "/images/themes/safety-3.webp",
    description: "街灯と家の絵",
  },
  {
    kind: "illustration",
    theme: "福祉・医療",
    src: "/images/themes/welfare.webp",
    description: "病院の建物の絵",
  },
  {
    kind: "illustration",
    theme: "福祉・医療",
    src: "/images/themes/welfare-2.webp",
    description: "薬箱と体温計と薬の絵",
  },
  {
    kind: "illustration",
    theme: "福祉・医療",
    src: "/images/themes/welfare-3.webp",
    description: "スロープと手すりのある家の絵",
  },
  {
    kind: "illustration",
    theme: "予算・税・料金",
    src: "/images/themes/budget.webp",
    description: "お金と電卓の絵",
  },
  {
    kind: "illustration",
    theme: "予算・税・料金",
    src: "/images/themes/budget-2.webp",
    description: "棒グラフの絵",
  },
  {
    kind: "illustration",
    theme: "予算・税・料金",
    src: "/images/themes/budget-3.webp",
    description: "水道の蛇口と電卓の絵",
  },
];
