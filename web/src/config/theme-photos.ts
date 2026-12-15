/**
 * テーマのイメージ写真（議案に写真が無いときに、カードと議案ページに出す）
 *
 * 写真は横浜市西区「にしフォトギャラリー」のもの（CC BY 4.0・営利の利用と改変も可）。
 * 切り抜き・縮小・撮影情報の削除をして使っているので、出典と加工した旨を
 * 「写真の出典」のページ（routes.photoCredits）に書いている。
 * 人の顔が分かる写真・会社の看板が目立つ写真・寺社や政治の場面に見える写真は選ばない。
 * 写真は議案の内容とは関係のないイメージで、テーマに合うものが無いテーマは写真なし
 * （子育て・教育／福祉・医療／防災・防犯／交通／予算・税・料金／市役所・市会のしくみ）。
 * 交通は民間の鉄道の電車しか無く（このサイトの交通は市営バス・地下鉄が中心）、
 * 図書館はこのサイトでは文化・スポーツに入るので、どちらも使わない。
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
  /** 元の写真の題名（にしフォトギャラリーのページの「タイトル」のとおり） */
  originalTitle: string;
  /** 元の写真が載っているページ */
  pageUrl: string;
  /** 写っているもの（出典のページに書く） */
  description: string;
};

const NISHI = "https://www.city.yokohama.lg.jp/nishi/kusei/tokei/opendata";

/** 並びは、議案に写真のあるテーマが 2 つあるときに先に使う順 */
export const THEME_PHOTOS: readonly ThemePhoto[] = [
  {
    theme: "港・経済",
    src: "/images/themes/port.webp",
    originalTitle: "みなとみらい21地区１",
    pageUrl: `${NISHI}/20150708132904.html`,
    description: "海から見たみなとみらい",
  },
  {
    theme: "まちづくり・道路",
    src: "/images/themes/town.webp",
    originalTitle: "みなとみらい21地区３",
    pageUrl: `${NISHI}/20150708132904.html`,
    description: "みなとみらい21地区の街並み",
  },
  {
    theme: "環境・ごみ・公園",
    src: "/images/themes/park.webp",
    originalTitle: "グランモール公園",
    pageUrl: `${NISHI}/20150708133443.html`,
    description: "グランモール公園の紅葉",
  },
  {
    theme: "文化・スポーツ",
    src: "/images/themes/culture.webp",
    originalTitle: "横浜美術館",
    pageUrl: `${NISHI}/20150708133029.html`,
    description: "横浜美術館",
  },
];
