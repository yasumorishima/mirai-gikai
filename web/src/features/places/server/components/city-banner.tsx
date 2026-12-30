import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "@/components/link";
import { routes } from "@/lib/routes";
import { PLACES } from "../../shared/utils/places";

const PICTURES = [
  { src: "/places/city-top-light.webp", className: "dark:hidden" },
  { src: "/places/city-top-dark.webp", className: "hidden dark:block" },
];

/**
 * 横浜市の全体の立体へ行く、大きな看板。トップと「立体で見る市の建物と工事」の上に出す。
 * 1つの議案だけを目立たせないよう、市の全体と、議案の場所の印を写した絵を使う。
 */
export function CityBanner({
  compact = false,
}: {
  /** 数の説明を省いて低くする（トップ。広い画面では横の欄と並べるので、余白も詰める） */
  compact?: boolean;
}) {
  return (
    <Link
      href={routes.city3d()}
      className={`group flex items-center gap-1 overflow-hidden rounded-2xl border-2 border-mirai-press-border bg-mirai-place-sky p-3 text-mirai-text md:justify-between md:gap-8 md:px-8 large-font:max-[379px]:flex-col-reverse large-font:max-[379px]:items-stretch big-text:flex-col-reverse big-text:items-stretch ${
        compact ? "wide:gap-2 wide:px-4" : ""
      }`}
    >
      <span className="flex min-w-0 flex-1 flex-col gap-2.5">
        <span
          className={`font-bold text-xl leading-snug md:text-2xl ${compact ? "wide:text-xl" : ""}`}
        >
          <span className="inline-block">横浜市の</span>
          <span className="inline-block">全体を、</span>
          <span className="inline-block">立体で見る</span>
        </span>
        {!compact && (
          <span className="text-sm leading-snug">
            <span className="inline-block">86万を超える建物と、</span>
            <span className="inline-block">議案の場所{PLACES.length}か所</span>
          </span>
        )}
        <span className="flex print:hidden min-h-11 items-center justify-center gap-1.5 self-start whitespace-nowrap rounded-full bg-mirai-main px-3.5 font-bold text-base text-mirai-on-main group-hover:opacity-80 large-font:max-[379px]:self-stretch big-text:self-stretch">
          <span>動かして見る</span>
          <ArrowRight className="size-4 shrink-0" aria-hidden />
        </span>
      </span>
      {/* 出ていないほうの絵は読み込まれない（lazy で、display: none のため）。行き先は字で分かる */}
      {PICTURES.map(({ src, className }) => (
        <Image
          key={src}
          src={src}
          alt=""
          width={640}
          height={581}
          unoptimized
          className={`h-auto w-1/2 max-w-80 shrink-0 large-font:max-[379px]:mx-auto large-font:max-[379px]:w-3/4 big-text:mx-auto big-text:w-3/4 ${className}`}
        />
      ))}
    </Link>
  );
}
