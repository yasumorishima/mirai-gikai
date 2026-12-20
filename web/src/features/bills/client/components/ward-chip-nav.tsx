import { ChevronDown, MapPin } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { routes } from "@/lib/routes";
import type { WardChip } from "../../shared/utils/bill-wards";

interface WardChipNavProps {
  chips: WardChip[];
  /** いま見ている区（区の一覧のページで色を変える） */
  activeWard?: string;
  heading?: string;
}

/**
 * 区のボタン（18 区）。数が多いので、いつも畳んでおく。
 * 議案の無い区は押せない文字にする（押しても空の一覧になるだけなので）。
 */
export function WardChipNav({
  chips,
  activeWard,
  heading = "住んでいる区で探す",
}: WardChipNavProps) {
  if (chips.length === 0) return null;
  return (
    <nav aria-label={heading}>
      <details className="group/ward">
        <summary className="flex h-12 cursor-pointer list-none items-center justify-between text-base font-bold [&::-webkit-details-marker]:hidden">
          <span className="flex items-center gap-2">
            <MapPin className="size-5 text-primary-accent" aria-hidden />
            <span>{heading}</span>
          </span>
          <ChevronDown
            className="h-5 w-5 transition-transform group-open/ward:rotate-180"
            aria-hidden
          />
        </summary>
        <p className="mb-2 text-sm text-mirai-text-secondary">
          要約に場所（施設・工事・道路など）の区が書かれた議案だけです。市の全体にかかる議案は入っていません。
        </p>
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-2">
          {chips.map(({ ward, count }) => {
            const active = ward === activeWard;
            const box =
              "flex min-h-12 w-full flex-col justify-center gap-0.5 rounded-xl px-3 py-2 text-[0.9375rem] font-bold leading-snug";
            return (
              <li key={ward} className="flex">
                {count === 0 ? (
                  <span
                    className={`${box} bg-mirai-surface-grouped text-mirai-text-secondary`}
                  >
                    <span className="whitespace-nowrap">{ward}</span>
                    <span className="text-sm font-medium">まだありません</span>
                  </span>
                ) : (
                  <Link
                    href={routes.searchByWard(ward) as Route}
                    aria-current={active ? "page" : undefined}
                    className={`${box} transition-colors ${
                      active
                        ? "bg-mirai-gradient text-black"
                        : "bg-mirai-surface-grouped text-mirai-text hover:bg-mirai-surface-muted"
                    }`}
                  >
                    <span className="whitespace-nowrap">{ward}</span>
                    <span className="text-sm font-medium text-mirai-text-secondary">
                      {count}件
                    </span>
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </details>
    </nav>
  );
}
