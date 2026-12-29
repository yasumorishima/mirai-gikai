import { ChevronRight, Users } from "lucide-react";
import { FoldCard } from "@/components/fold-card";
import { PRESS_CLASS } from "@/components/press-style";
import { TextLink } from "@/components/text-link";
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
  /** そのうち、全会一致でなかった数 */
  split: number;
  /** 上の一覧に出ている議案の id（1 件も出ていない会派の行は押せなくする） */
  listedIds: ReadonlySet<string>;
};

/**
 * 会派ごとに、決まった結果と違う側だった議案を印で並べる（一覧の下に畳んでおく）。
 * 並びは市の賛否一覧の順（数の多い順にしない）。評価の言葉は書かない
 */
export function SessionFactionSides({
  slug,
  factions,
  totalVotes,
  split,
  listedIds,
}: Props) {
  const others = factions.filter((f) => f.otherSide.length > 0);
  const same = factions.filter((f) => f.otherSide.length === 0 && f.voted > 0);
  const canPick = others.some((f) =>
    isResultListed({ bills: f.otherSide }, listedIds)
  );
  if (others.length === 0 && split === 0) return null;
  return (
    <FoldCard
      id="session-factions"
      icon={Users}
      heading="会派ごとの賛否"
      gist={`全会一致でなかったのは、賛否の分かる${totalVotes}件のうち${split}件`}
    >
      {others.length > 0 && (
        <div className="flex flex-col gap-2 text-sm leading-relaxed text-mirai-text">
          <h3 className="text-base font-bold text-black">
            <Phrased text="決まった結果と違う側だった会派と議案" />
          </h3>
          <p>
            <Phrased text="本会議の採決で、会派が、決まった結果と違う側だった議案です。可決した議案に反対した、不採択になった請願の採択を求めた、などです。印1つが議案1件です。" />
          </p>
          {canPick && (
            <p className="print:hidden">
              <Phrased text="会派を押すと、上の一覧がその議案だけになります。" />
            </p>
          )}
          {/* <li> を使わない理由は session-results-summary.tsx と同じ（ふりがな） */}
          <div role="list" className="flex flex-col gap-2">
            {others.map((f) => (
              <div role="listitem" key={f.name} className="break-inside-avoid">
                {isResultListed({ bills: f.otherSide }, listedIds) ? (
                  <SessionResultLink
                    href={routes.sessionBillsByFaction(slug, f.name)}
                    className={`flex min-h-12 items-center gap-2 rounded-xl px-3 py-2.5 ${PRESS_CLASS}`}
                  >
                    <RowBody faction={f} />
                    <ChevronRight
                      aria-hidden
                      className="size-5 shrink-0 text-primary-accent print:hidden"
                    />
                  </SessionResultLink>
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
      )}
      {split > 0 && (
        <TextLink href={routes.factions(slug)}>
          この回の、会派ごとの賛否をくわしく見る
        </TextLink>
      )}
    </FoldCard>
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
