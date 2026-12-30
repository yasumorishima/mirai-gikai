import { Eye } from "lucide-react";
import { FOLD_SUMMARY_GIST_CLASS, FoldMark } from "@/components/fold-mark";
import { IconLabel } from "@/components/icon-label";
import Link from "@/components/link";
import { LOOK_GROUPS } from "@/components/look-pages";
import { PRESS_CLASS } from "@/components/press-style";
import { Phrased } from "@/lib/phrase/phrased";

/** 図や一覧で市会を見るページへの入口（トップ用）。知りたいことで分け、畳んでおく */
export function LookLinks() {
  return (
    <nav
      aria-labelledby="look-links-heading"
      className="flex flex-col rounded-2xl border border-mirai-panel bg-white px-4 pt-4 pb-1"
    >
      <h2 id="look-links-heading" className="text-base font-bold">
        <IconLabel icon={Eye}>見て分かる市会</IconLabel>
      </h2>
      {LOOK_GROUPS.map(({ id, heading, gist, icon, pages }) => (
        <details
          key={id}
          id={id}
          className="border-b border-mirai-border last:border-b-0"
        >
          <summary className={`${FOLD_SUMMARY_GIST_CLASS} px-0`}>
            <h3 className="text-base font-bold">
              <IconLabel icon={icon}>{heading}</IconLabel>
            </h3>
            <span className="row-span-2">
              <FoldMark />
            </span>
            <span className="text-sm text-mirai-text">
              <Phrased text={gist} />
            </span>
          </summary>
          <div
            role="list"
            className="grid grid-cols-2 gap-2 pb-4 md:grid-cols-3 big-text:grid-cols-1 large-font:max-[359px]:grid-cols-1"
          >
            {pages.map(({ href, label, gist, icon: Icon }) => (
              <div
                role="listitem"
                key={href}
                className="flex last:odd:col-span-full md:last:odd:col-auto"
              >
                <Link
                  href={href}
                  className={`flex w-full items-start gap-2 rounded-xl px-2.5 py-2.5 ${PRESS_CLASS}`}
                >
                  <Icon
                    className="size-6 shrink-0 text-primary-accent"
                    aria-hidden
                  />
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-[0.9375rem] font-bold leading-snug">
                      <Phrased text={label} />
                    </span>
                    <span className="text-sm leading-snug">
                      <Phrased text={gist} />
                    </span>
                  </span>
                </Link>
              </div>
            ))}
          </div>
        </details>
      ))}
    </nav>
  );
}
