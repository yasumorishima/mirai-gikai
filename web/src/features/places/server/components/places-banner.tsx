import { Box } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { PRESS_CLASS } from "@/components/press-style";
import { RowArrow } from "@/components/row-arrow";
import { routes } from "@/lib/routes";
import { PLACES } from "../../shared/utils/places";

const PICTURES = [
  { src: "/places/home-light.webp", className: "dark:hidden" },
  { src: "/places/home-dark.webp", className: "hidden dark:block" },
];

/**
 * トップの大きな絵。押すと「立体で見る市の建物と工事」の一覧へ。
 * 絵はマリンタワーのまわりを写したもの。1つの議案だけを目立たせないよう、議案ではなく一覧へつなぐ。
 */
export function PlacesBanner() {
  return (
    <Link
      href={routes.places()}
      className={`block overflow-hidden rounded-2xl ${PRESS_CLASS}`}
    >
      {/* 出ていないほうの絵は読み込まれない（lazy で、display: none のため）。行き先は下の字で分かる */}
      {PICTURES.map(({ src, className }) => (
        <Image
          key={src}
          src={src}
          alt=""
          width={1080}
          height={480}
          unoptimized
          className={`aspect-9/4 w-full object-cover ${className}`}
        />
      ))}
      <span className="flex items-center gap-3 px-4 py-2.5">
        <Box
          className="size-5 shrink-0 text-primary-accent"
          aria-hidden="true"
        />
        <span className="flex min-w-0 grow flex-col">
          <span className="font-bold">横浜を、立体で見る</span>
          <span className="text-xs text-mirai-text-secondary">
            学校や橋など、市の建物と工事{PLACES.length}か所
          </span>
        </span>
        <RowArrow />
      </span>
    </Link>
  );
}
