import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { FOLD_SUMMARY_CLASS, FoldMark } from "@/components/fold-mark";
import { PRESS_CLASS } from "@/components/press-style";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import { SessionResultLink } from "../../client/components/session-result-link";
import {
  type FactionSides,
  factionNameLabel,
  factionSidesLabel,
  sameSideNames,
} from "../../shared/utils/faction-sides";
import { isResultListed } from "../../shared/utils/session-results";
import { Mark } from "./session-results-summary";

type Props = {
  slug: string;
  factions: FactionSides[];
  /** 賛否が分かる採決の数 */
  totalVotes: number;
  /** 下の一覧に出ている議案の id（1 件も出ていない会派の行は押せなくする） */
  listedIds: ReadonlySet<string>;
  /** 議案の一覧が別のページにあるとき（押すと、そのページの一覧へ移る） */
  away?: boolean;
};

/**
 * 会派ごとに、決まった結果と違う側だった議案を印で並べる（畳んでおく）。
 * 並びは市の賛否一覧の順（数の多い順にしない）。評価の言葉は書かない
 */
export function SessionFactionSides({
  slug,
  factions,
  totalVotes,
  listedIds,
  away = false,
}: Props) {
  const others = factions.filter((f) => f.otherSide.length > 0);
  const same = factions.filter((f) => f.otherSide.length === 0 && f.voted > 0);
  if (others.length === 0) return null;
  const canPick = others.some((f) =>
    isResultListed({ bills: f.otherSide }, listedIds)
  );
  const PickLink = away ? Link : SessionResultLink;
  return (
    <details className="rounded-2xl border border-mirai-panel bg-white px-4 py-1 text-black md:px-6">
      <summary className={FOLD_SUMMARY_CLASS}>
        <span>
          <Phrased text="決まった結果と違う側だった会派と議案" />
        </span>
        <FoldMark />
      </summary>
      <div className="mt-2 mb-3 flex flex-col gap-2 text-sm leading-relaxed text-mirai-text">
        <p>
          <Phrased text="本会議の採決で、会派が、決まった結果と違う側だった議案です。可決した議案に反対した、不採択になった請願の採択を求めた、などです。印1つが議案1件です。" />
        </p>
        {canPick && (
          <p className="print:hidden">
            <Phrased
              text={
                away
                  ? "会派を押すと、その議案だけの一覧のページへ移ります。"
                  : "会派を押すと、その議案だけを下に出します。"
              }
            />
          </p>
        )}
        {/* <li> を使わない理由は session-results-summary.tsx と同じ（ふりがな） */}
        <div role="list" className="flex flex-col gap-2">
          {others.map((f) => (
            <div role="listitem" key={f.name} className="break-inside-avoid">
              {isResultListed({ bills: f.otherSide }, listedIds) ? (
                <PickLink
                  href={routes.sessionBillsByFaction(slug, f.name)}
                  className={`flex min-h-12 items-center gap-2 rounded-xl px-3 py-2.5 ${PRESS_CLASS}`}
                >
                  <RowBody faction={f} />
                  <ChevronRight
                    aria-hidden
                    className="size-5 shrink-0 text-primary-accent print:hidden"
                  />
                </PickLink>
              ) : (
                <div className="flex min-h-12 items-center rounded-xl border border-mirai-border px-3 py-2.5">
                  <RowBody faction={f} />
                </div>
              )}
            </div>
          ))}
        </div>
        {same.length > 0 && (
          <p>
            <Phrased
              text={`加わった採決のすべてで、決まった結果と同じ側だった会派：${sameSideNames(same, totalVotes)}`}
            />
          </p>
        )}
        <p>
          <Phrased text="会派は、市会の賛否の一覧に出た順です。名前は短くしています。人数は、この回でいちばん多かったときの数です。" />
        </p>
      </div>
    </details>
  );
}

function RowBody({ faction }: { faction: FactionSides }) {
  return (
    <span className="flex min-w-0 flex-1 flex-col gap-1.5">
      <span className="flex flex-col">
        <span className="text-base font-bold text-black">
          <Phrased text={factionNameLabel(faction)} />
        </span>
        <span className="text-sm">
          <Phrased text={factionSidesLabel(faction)} />
        </span>
      </span>
      <span aria-hidden="true" className="flex flex-wrap gap-1">
        {faction.otherSide.map((id) => (
          <Mark key={id} split />
        ))}
      </span>
    </span>
  );
}
