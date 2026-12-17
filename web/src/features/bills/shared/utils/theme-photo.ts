import {
  BILL_KIND_IMAGES,
  type BillKindImage,
} from "@/config/bill-kind-images";
import { THEME_PHOTOS, type ThemePhoto } from "@/config/theme-photos";
import type { BillTag } from "../types";
import { getBillKind } from "./bill-kind";

/**
 * 議案のテーマから、出す絵を 1 枚選ぶ。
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
  /** 議案の写真なら議案の名前。種別・テーマの絵は飾りなので空 */
  alt: string;
  /** 種別の絵のとき、その絵（カードの隅に種別の名前を出す） */
  kindImage: BillKindImage | null;
  /** テーマの絵のとき、その絵（カードの隅に「イメージ」と出す） */
  themePhoto: ThemePhoto | null;
};

/**
 * 議案に出す絵。議案の写真があればそれ、無ければ種別の絵（契約・予算など）、
 * 種別の絵が無い議案（条例など）はテーマの絵、どれも無ければ null
 */
export function getBillImage(
  bill: {
    bill_number: string | null;
    thumbnail_url: string | null;
    name: string;
    tags: Pick<BillTag, "label">[];
  },
  photos: readonly ThemePhoto[] = THEME_PHOTOS
): BillImage | null {
  if (bill.thumbnail_url) {
    return {
      src: bill.thumbnail_url,
      alt: bill.name,
      kindImage: null,
      themePhoto: null,
    };
  }
  const kind = getBillKind(bill);
  if (kind) {
    const kindImage = BILL_KIND_IMAGES[kind];
    return { src: kindImage.src, alt: "", kindImage, themePhoto: null };
  }
  const themePhoto = getThemePhoto(bill.tags, photos);
  return themePhoto
    ? { src: themePhoto.src, alt: "", kindImage: null, themePhoto }
    : null;
}

/** カードの絵の隅に出す短い字（種別の絵は種別の名前、テーマの絵は「イメージ」、議案の写真は出さない） */
export function getBillImageLabel(image: BillImage): string | null {
  if (image.kindImage) return image.kindImage.label;
  if (image.themePhoto) return "イメージ";
  return null;
}
