import { Eye } from "lucide-react";
import Link from "next/link";
import { IconLabel } from "@/components/icon-label";
import { LOOK_PAGES } from "@/components/look-pages";
import { PRESS_CLASS } from "@/components/press-style";
import { Phrased } from "@/lib/phrase/phrased";

/** 図や一覧で市会を見るページへの入口（トップ用） */
export function LookLinks() {
  return (
    <nav
      aria-labelledby="look-links-heading"
      className="flex flex-col gap-3 rounded-2xl border border-mirai-panel bg-white p-4"
    >
      <h2 id="look-links-heading" className="text-base font-bold">
        <IconLabel icon={Eye}>見て分かる市会</IconLabel>
      </h2>
      <div
        role="list"
        className="grid grid-cols-2 gap-2 md:grid-cols-3 big-text:grid-cols-1 large-font:max-[359px]:grid-cols-1"
      >
        {LOOK_PAGES.map(({ href, label, gist, icon: Icon }) => (
          <div
            role="listitem"
            key={href}
            className="flex last:odd:col-span-full md:last:odd:col-auto md:last:nth-[3n+1]:col-span-full"
          >
            <Link
              href={href}
              className={`flex w-full flex-col gap-1 rounded-xl px-3 py-3 ${PRESS_CLASS}`}
            >
              <Icon className="size-7 text-primary-accent" aria-hidden />
              <span className="text-[0.9375rem] font-bold leading-snug">
                <Phrased text={label} />
              </span>
              <span className="text-sm leading-snug">
                <Phrased text={gist} />
              </span>
            </Link>
          </div>
        ))}
      </div>
    </nav>
  );
}
