import { CalendarDays, ChevronDown } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { IconLabel } from "@/components/icon-label";
import { routes } from "@/lib/routes";
import { eraYear, type WardYear } from "../../shared/utils/ward-years";

interface WardYearNavProps {
  ward: string;
  years: WardYear[];
  /** いま絞っている年（西暦）。無しは全部の年 */
  current?: number;
}

/**
 * 区の一覧を年でしぼるボタン（件数つき・0 件の年は出さない）。
 * 議案を先に見せたいので畳んでおき、いまの年は見出しに出す。
 */
export function WardYearNav({ ward, years, current }: WardYearNavProps) {
  const links = years.filter((y) => y.counts[ward] > 0);
  if (links.length < 2) return null;
  const items = [
    {
      year: undefined,
      label: "全部の年",
      note: `${links.reduce((sum, y) => sum + y.counts[ward], 0)}件`,
    },
    ...links.map((y) => ({
      year: y.year,
      label: eraYear(y.year),
      note: `${y.year}年・${y.counts[ward]}件`,
    })),
  ];
  return (
    <nav aria-label="年でしぼる">
      {/* 別の年へ移ったら畳み直す（ふりがなが付いた文字を React が書き換えないようにも） */}
      <details
        key={current ?? "all"}
        className="group/year rounded-2xl bg-white px-4 py-1"
      >
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between text-base font-bold [&::-webkit-details-marker]:hidden">
          <IconLabel icon={CalendarDays}>
            {`年でしぼる（いまは${current ? eraYear(current) : "全部の年"}）`}
          </IconLabel>
          <ChevronDown
            className="size-5 shrink-0 transition-transform group-open/year:rotate-180"
            aria-hidden
          />
        </summary>
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-2 pt-1 pb-3">
          {items.map(({ year, label, note }) => (
            <li key={label} className="flex">
              <Link
                href={routes.searchByWard(ward, year) as Route}
                aria-current={year === current ? "page" : undefined}
                className={`flex min-h-12 w-full flex-col justify-center gap-0.5 rounded-xl px-3 py-2 text-[0.9375rem] font-bold leading-snug transition-colors ${
                  year === current
                    ? "bg-mirai-gradient text-black"
                    : "bg-mirai-surface-grouped text-mirai-text hover:bg-mirai-surface-muted"
                }`}
              >
                <span>{label}</span>
                <span className="text-sm font-medium text-mirai-text-secondary">
                  {note}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </details>
    </nav>
  );
}
