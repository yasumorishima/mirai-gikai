import { THEME_PHOTOS, type ThemePhoto } from "@/config/theme-photos";
import type { BillTag } from "../types";

/** 文字列から 0 以上の整数を作る（同じ文字列なら、サーバーでもブラウザでも同じ数） */
export function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash;
}

/**
 * 議案ごとに、テーマの何枚目の絵を出すかを決める数。
 * 議案の番号（「市第20号議案」の 20）を使うと、番号の続いた同じテーマの議案が並んだとき違う絵になる。
 * 番号の無い議案は ID から作る。
 */
export function getBillImageSeed(bill: {
  id: string;
  bill_number: string | null;
}): number {
  // 「令和6年度請願第24号」のように前に年度が付くものがあるので、「第N号」の N を先に探す
  const number =
    bill.bill_number?.match(/第(\d+)/)?.[1] ??
    bill.bill_number?.match(/\d+/)?.[0];
  return number ? Number(number) : hashString(bill.id);
}

/**
 * 議案のテーマから、出すイメージ（写真か絵）を 1 枚選ぶ。
 * テーマが 2 つあるときは、議案のテーマの並び（カードに並ぶ順＝テーマのボタンの順）で
 * 先のテーマのもの。合うものが無ければ null。
 * 1 つのテーマに何枚かあるときは、seed（getBillImageSeed）で選ぶ。同じ議案ならカードと議案のページで同じ絵になる。
 * DB のテーマの名前は「名前＋絵文字」（例「交通🚌」・yokohama-data の tagLabel）なので、名前で始まるかで比べる。
 */
export function getThemePhoto(
  tags: Pick<BillTag, "label">[],
  seed: number,
  photos: readonly ThemePhoto[] = THEME_PHOTOS
): ThemePhoto | null {
  for (const tag of tags) {
    const candidates = photos.filter((p) => tag.label.startsWith(p.theme));
    if (candidates.length > 0) {
      return candidates[seed % candidates.length];
    }
  }
  return null;
}

export type BillImage = {
  src: string;
  /** 議案の写真なら議案の名前。テーマのイメージ写真は飾りなので空 */
  alt: string;
  /** テーマのイメージ写真のとき、その写真（出典の案内に使う） */
  themePhoto: ThemePhoto | null;
};

/** 議案に出す写真。議案の写真があればそれ、無ければテーマのイメージ写真、どちらも無ければ null */
export function getBillImage(
  bill: {
    id: string;
    bill_number: string | null;
    thumbnail_url: string | null;
    name: string;
    tags: Pick<BillTag, "label">[];
  },
  photos: readonly ThemePhoto[] = THEME_PHOTOS
): BillImage | null {
  if (bill.thumbnail_url) {
    return { src: bill.thumbnail_url, alt: bill.name, themePhoto: null };
  }
  const themePhoto = getThemePhoto(bill.tags, getBillImageSeed(bill), photos);
  return themePhoto ? { src: themePhoto.src, alt: "", themePhoto } : null;
}
