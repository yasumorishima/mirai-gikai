"use client";

import { ArrowRight, MapPin } from "lucide-react";
import Link from "next/link";
import { PRESS_CLASS } from "@/components/press-style";
import { routes } from "@/lib/routes";
import { parseMyWard } from "../../shared/utils/my-ward";
import { useMyWard } from "../hooks/use-my-ward";

/** トップの、区のまとめへの入口。「自分の区」を残していれば、その区を開く */
export function MyWardLink({ wards }: { wards: readonly string[] }) {
  const ward = parseMyWard(useMyWard(), wards);
  return (
    <Link
      // 区が分かったら作り直す（ふりがなが付いた文字は React が書き換えられない）
      key={ward ?? "none"}
      href={routes.wards(ward)}
      className={`flex min-h-12 items-center gap-3 rounded-2xl px-4 py-3 text-base font-bold ${PRESS_CLASS}`}
    >
      <MapPin className="size-5 shrink-0 text-primary-accent" aria-hidden />
      <span className="flex min-w-0 flex-1 flex-col">
        <span>
          {ward ? `${ward}のまとめを見る` : "住んでいる区のまとめを見る"}
        </span>
        <span className="text-xs font-normal text-mirai-text-secondary">
          議案・市の施設・工事
        </span>
      </span>
      <ArrowRight className="size-5 shrink-0 text-primary-accent" aria-hidden />
    </Link>
  );
}
