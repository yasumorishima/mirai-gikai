import { IconLabel } from "@/components/icon-label";
import { RailFold } from "@/components/layouts/rail-fold";
import Link from "@/components/link";
import { LOOK_GROUPS } from "@/components/look-pages";
import { PRESS_CLASS } from "@/components/press-style";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";

/**
 * 図や一覧で市会を見るページへの入口（トップ用）。知りたいことで分け、畳んでおく。
 * 広い画面では畳まず、組ごとの列に、名前だけのリンクを並べる。
 * 市の全体の立体は、すぐ上の看板（CityBanner）にあるので入れない
 */
export function LookLinks() {
  return (
    <nav
      aria-label="市会を見る・知る"
      className="joined-folds look-columns rounded-2xl border border-mirai-panel bg-white wide:grid wide:grid-cols-3"
    >
      {LOOK_GROUPS.map(({ id, heading, gist, icon, pages }) => (
        <RailFold
          key={id}
          id={id}
          level={3}
          heading={<IconLabel icon={icon}>{heading}</IconLabel>}
          gist={gist}
          gistNode={<Phrased text={gist} />}
        >
          <div
            role="list"
            className="grid grid-cols-2 gap-2 md:grid-cols-3 big-text:grid-cols-1 large-font:max-[359px]:grid-cols-1 wide:grid-cols-1 wide:gap-0"
          >
            {pages
              .filter(({ href }) => href !== routes.city3d())
              .map(({ href, label, gist, icon: Icon }) => (
                <div
                  role="listitem"
                  key={href}
                  className="flex last:odd:col-span-full md:last:odd:col-auto"
                >
                  <Link
                    href={href}
                    className={`look-link flex w-full items-start gap-2 rounded-xl px-2.5 py-2.5 ${PRESS_CLASS}`}
                  >
                    <Icon
                      className="size-6 shrink-0 text-primary-accent wide:hidden"
                      aria-hidden
                    />
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="text-[0.9375rem] font-bold leading-snug">
                        <Phrased text={label} />
                      </span>
                      <span className="text-sm leading-snug wide:hidden">
                        <Phrased text={gist} />
                      </span>
                    </span>
                  </Link>
                </div>
              ))}
          </div>
        </RailFold>
      ))}
    </nav>
  );
}
