import { THEME_PHOTOS, type ThemePhoto } from "@/config/theme-photos";
import type { BillTag } from "../types";

/**
 * 議案のテーマから、出すイメージ（写真か絵）を 1 枚選ぶ。
 * テーマが 2 つあるときは、議案のテーマの並び（カードに並ぶ順＝テーマのボタンの順）で
 * 先のテーマのもの。合うものが無ければ null。
 * DB のテーマの名前は「名前＋絵文字」（例「交通🚌」・yokohama-data の tagLabel）なので、名前で始まるかで比べる。
 */
export function getThemePhoto(
  tags: Pick<BillTag, "label">[],
  photos: readonly ThemePhoto[] = THEME_PHOTOS
): ThemePhoto | null {
  for (const tag of tags) {
    const photo = photos.find((p) => tag.label.startsWith(p.theme));
    if (photo) return photo;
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
    thumbnail_url: string | null;
    name: string;
    tags: Pick<BillTag, "label">[];
  },
  photos: readonly ThemePhoto[] = THEME_PHOTOS
): BillImage | null {
  if (bill.thumbnail_url) {
    return { src: bill.thumbnail_url, alt: bill.name, themePhoto: null };
  }
  const themePhoto = getThemePhoto(bill.tags, photos);
  return themePhoto ? { src: themePhoto.src, alt: "", themePhoto } : null;
}
