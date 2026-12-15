/**
 * テーマのイメージ（議案に写真が無いときに、カードと議案ページに出す）
 *
 * 写真は横浜市西区「にしフォトギャラリー」と緑区「緑区フォトアーカイブ」のもの
 * （どちらも CC BY 4.0・営利の利用と改変も可）。切り抜き・縮小・撮影情報の削除をして
 * 使っているので、出典と加工した旨を「写真と絵の出典」のページ（routes.photoCredits）に書いている。
 * 人の顔が分かる写真・会社の看板が目立つ写真・寺社や政治の場面に見える写真は選ばない。
 * 使える写真が見つからないテーマ（福祉・医療／防災・防犯／交通／予算・税・料金／
 * 市役所・市会のしくみ）は、このサイトで描いた線画の絵を出す（トップの港の景色と同じ描き方）。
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

/** テーマごとの写真か絵（どれを出すかは議案のテーマの並びで決まる・getThemePhoto） */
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
    kind: "photo",
    theme: "まちづくり・道路",
    src: "/images/themes/town.webp",
    source: "nishi",
    originalTitle: "みなとみらい21地区３",
    pageUrl: `${NISHI}/20150708132904.html`,
    description: "みなとみらい21地区の街並み",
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
    theme: "文化・スポーツ",
    src: "/images/themes/culture.webp",
    source: "nishi",
    originalTitle: "横浜美術館",
    pageUrl: `${NISHI}/20150708133029.html`,
    description: "横浜美術館",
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
    theme: "市役所・市会のしくみ",
    src: "/images/themes/cityhall.webp",
    description: "役所の建物の絵",
  },
  {
    kind: "illustration",
    theme: "交通",
    src: "/images/themes/transport.webp",
    description: "電車とバスの絵",
  },
  {
    kind: "illustration",
    theme: "防災・防犯",
    src: "/images/themes/safety.webp",
    description: "消防車と家の絵",
  },
  {
    kind: "illustration",
    theme: "福祉・医療",
    src: "/images/themes/welfare.webp",
    description: "病院の建物の絵",
  },
  {
    kind: "illustration",
    theme: "予算・税・料金",
    src: "/images/themes/budget.webp",
    description: "お金と電卓の絵",
  },
];
