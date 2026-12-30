import { MapPin } from "lucide-react";
import type { Route } from "next";
import Link from "@/components/link";
import { routes } from "@/lib/routes";

interface BillWardsProps {
  wards: readonly string[];
}

/**
 * 議案ページの頭に出す「場所のある区」（要約に区が書かれた議案だけ）。区を押すとその区の議案の一覧へ。
 * <li> だと、ふりがなが中身を書き換えて Link が効かなくなるので、div で書く
 */
export function BillWards({ wards }: BillWardsProps) {
  if (wards.length === 0) return null;
  return (
    <div className="flex gap-2 text-sm">
      <MapPin className="size-5 shrink-0 text-primary-accent" aria-hidden />
      <div>
        <p className="font-bold">場所のある区</p>
        <div role="list" className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
          {wards.map((ward) => (
            <div role="listitem" key={ward}>
              <Link
                href={routes.searchByWard(ward) as Route}
                className="font-bold underline underline-offset-2"
              >
                {ward}
                <span className="sr-only">の議案を見る</span>
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
