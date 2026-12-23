import "server-only";
import { ChevronDown, ExternalLink } from "lucide-react";
import { NewTabNote } from "@/components/ui/new-tab-note";
import { Phrased } from "@/lib/phrase/phrased";
import type { BillVote } from "../../../shared/types/bill-vote";
import {
  committeeReportNote,
  isBeforeVoteRecords,
  isUnanimous,
  minorityFactions,
  motionLabel,
  summarizeFactions,
  voteDateLabel,
  voteHeadline,
} from "../../../shared/utils/bill-vote-summary";
import { FactionSeats, VoteArc } from "./vote-seats";

/** 市会の「会派別態度一覧」のページ（令和2年第2回定例会より前の分もここから見られる） */
const VOTE_INDEX_URL =
  "https://www.city.yokohama.lg.jp/shikai/kiroku/kekka/kaihabetsu.html";

interface BillVoteCardProps {
  votes: BillVote[];
  billNumber: string;
  /** 議案が載っている会期の始まりの日（賛否の一覧が無い時期かを見る） */
  sessionStartDate: string | null;
}

/**
 * 本会議で、会派ごとに賛成・反対のどちらだったか。
 * 市の賛否一覧の PDF から取り込んだ事実だけを、PDF の会派の順に出す
 */
export function BillVoteCard({
  votes,
  billNumber,
  sessionStartDate,
}: BillVoteCardProps) {
  if (votes.length === 0) {
    if (!isBeforeVoteRecords(sessionStartDate, billNumber)) return null;
    return (
      <section>
        <h2 className="mb-4 text-[1.375rem] font-bold">
          <span aria-hidden="true">🗳️</span>会派の賛否
        </h2>
        <div className="rounded-2xl border bg-white px-6 py-5 text-sm leading-relaxed text-mirai-text">
          <p>
            <Phrased text="このころの会派ごとの賛否は、ここには載せていません。" />
          </p>
          <SourceLink
            href={VOTE_INDEX_URL}
            label="横浜市会の「会派別態度一覧」のページで見る"
          />
        </div>
      </section>
    );
  }

  return (
    <section>
      <h2 className="mb-4 text-[1.375rem] font-bold">
        <span aria-hidden="true">🗳️</span>会派の賛否
      </h2>
      <div className="flex flex-col gap-4">
        {votes.map((vote, i) => (
          // 同じ日に提出者の無い動議が 2 つあることもあるので、順番も鍵に入れる
          <VoteBlock key={`${vote.date}-${vote.motion}-${i}`} vote={vote} />
        ))}
      </div>
    </section>
  );
}

function VoteBlock({ vote }: { vote: BillVote }) {
  const motion = motionLabel(vote);
  const note = committeeReportNote(vote);
  const unanimous = isUnanimous(vote);
  const factions = summarizeFactions(vote);
  // 多い側と違う態度の会派だけを先に出す（残りは畳む）
  const { listed, othersNote } = minorityFactions(vote);

  return (
    <div className="rounded-2xl border bg-white px-6 py-5 text-mirai-text">
      <p className="text-sm text-mirai-text-secondary">
        {voteDateLabel(vote.date)}
        {motion && (
          <>
            ・<Phrased text={motion} />
          </>
        )}
      </p>
      <p className="mt-1 text-lg font-bold">
        <Phrased text={voteHeadline(vote)} />
      </p>
      {note && (
        <p className="mt-2 text-sm leading-relaxed text-mirai-text-secondary">
          <Phrased text={note} />
        </p>
      )}

      {!unanimous && (
        <>
          <VoteArc vote={vote} />
          <ul className="mt-4 flex flex-col gap-2 text-sm">
            {listed.map((f) => (
              <li
                key={f.name}
                className="flex flex-wrap justify-between gap-x-4 gap-y-1 border-b border-mirai-border pb-2 last:border-0"
              >
                <span className="font-bold">
                  <Phrased text={f.name} />
                </span>
                <span className="text-mirai-text-secondary">{f.label}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-mirai-text-secondary">{othersNote}</p>
          <details className="group mt-3 text-sm">
            <summary className="flex cursor-pointer list-none items-center gap-1 py-1 font-bold text-primary-accent [&::-webkit-details-marker]:hidden">
              すべての会派を見る
              <ChevronDown
                className="h-4 w-4 transition-transform group-open:rotate-180"
                aria-hidden
              />
            </summary>
            <ul className="mt-2 flex flex-col gap-2">
              {factions.map((f, i) => (
                <li
                  key={f.name}
                  className="flex flex-wrap justify-between gap-x-4 gap-y-1 border-b border-mirai-border pb-2 last:border-0"
                >
                  <Phrased text={f.name} />
                  <span className="text-mirai-text-secondary">{f.label}</span>
                  <FactionSeats faction={vote.factions[i]} />
                </li>
              ))}
            </ul>
          </details>
        </>
      )}

      <SourceLink
        href={vote.sourceUrl}
        label="議員ひとりずつの賛否を、横浜市会の賛否の一覧（PDF）で見る"
      />
    </div>
  );
}

function SourceLink({ href, label }: { href: string; label: string }) {
  return (
    <p className="mt-4 text-sm">
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 underline underline-offset-[3px] hover:opacity-70"
      >
        <Phrased text={label} />
        <ExternalLink className="h-3 w-3 shrink-0" aria-hidden />
        <NewTabNote />
      </a>
    </p>
  );
}
