/**
 * テーマのイメージ写真（議案に写真が無いときに、カードと議案ページに出す）
 *
 * 写真は横浜市西区「にしフォトギャラリー」のもの（CC BY 4.0・営利の利用と改変も可）。
 * 切り抜き・縮小・撮影情報の削除をして使っているので、出典と加工した旨を
 * 「写真の出典」のページ（routes.photoCredits）に書いている。
 * 人の顔が分かる写真・会社の看板が目立つ写真・寺社や政治の場面に見える写真は選ばない。
 * 合う写真が無いテーマ（福祉・医療／防災・防犯／予算・税・料金／市役所・市会のしくみ）は写真なし。
 */

export const THEME_PHOTO_SOURCE = {
  name: "にしフォトギャラリー（横浜市西区）",
  url: "https://www.city.yokohama.lg.jp/nishi/kusei/tokei/opendata/20150708131523.html",
  license: "クリエイティブ・コモンズ 表示 4.0 国際（CC BY 4.0）",
  licenseUrl: "https://creativecommons.org/licenses/by/4.0/legalcode.ja",
} as const;

export type ThemePhoto = {
  /** テーマの名前（tags.json の name と同じ） */
  theme: string;
  /** public の下の写真の場所 */
  src: string;
  /** 元の写真の題名（にしフォトギャラリーのファイル名） */
  originalTitle: string;
  /** 写っているもの（出典のページに書く） */
  description: string;
};

/** 並びは、議案に写真のあるテーマが 2 つあるときに先に使う順 */
export const THEME_PHOTOS: readonly ThemePhoto[] = [
  {
    theme: "港・経済",
    src: "/images/themes/port.webp",
    originalTitle: "みなとみらい1",
    description: "海から見たみなとみらい",
  },
  {
    theme: "交通",
    src: "/images/themes/transit.webp",
    originalTitle: "石崎川",
    description: "石崎川の桜と、橋を渡る電車",
  },
  {
    theme: "まちづくり・道路",
    src: "/images/themes/town.webp",
    originalTitle: "みなとみらい21地区3",
    description: "みなとみらい21地区の街並み",
  },
  {
    theme: "環境・ごみ・公園",
    src: "/images/themes/park.webp",
    originalTitle: "グランモール公園",
    description: "グランモール公園の紅葉",
  },
  {
    theme: "文化・スポーツ",
    src: "/images/themes/culture.webp",
    originalTitle: "横浜美術館",
    description: "横浜美術館",
  },
  {
    theme: "子育て・教育",
    src: "/images/themes/education.webp",
    originalTitle: "中央図書館",
    description: "横浜市中央図書館",
  },
];
