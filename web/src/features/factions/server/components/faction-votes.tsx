import { ArrowRight, CalendarDays, Hand, HandHelping } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { FoldCard } from "@/components/fold-card";
import { FOLD_SUMMARY_GIST_CLASS, FoldMark } from "@/components/fold-mark";
import { FoldMemory } from "@/components/fold-memory";
import { IconLabel } from "@/components/icon-label";
import { JumpBackLink } from "@/components/jump-back-link";
import { PRESS_CLASS, PRESS_SELECTED_CLASS } from "@/components/press-style";
import { TextLink } from "@/components/text-link";
import { siteConfig } from "@/config/site.config";
import { getDifficultyLevel } from "@/features/bill-difficulty/server/loaders/get-difficulty-level";
import { PageShareButton } from "@/features/bills/client/components/share/page-share-button";
import { getBillHeadlines } from "@/features/bills/server/loaders/get-bill-headlines";
import {
  getBillVotes,
  isSplitVote,
} from "@/features/bills/server/loaders/get-bill-votes";
import type { BillHeadline } from "@/features/bills/server/repositories/bill-repository";
import { voteHeadline } from "@/features/bills/shared/utils/bill-vote-summary";
import { SessionFactionSides } from "@/features/council-sessions/server/components/session-faction-sides";
import type { CouncilSession } from "@/features/council-sessions/shared/types";
import type { SessionResult } from "@/features/council-sessions/shared/types/session-result";
import { buildFactionSides } from "@/features/council-sessions/shared/utils/faction-sides";
import {
  groupSessionsByYear,
  withWesternYear,
} from "@/features/council-sessions/shared/utils/group-sessions-by-year";
import { env } from "@/lib/env";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import {
  lastMainVote,
  type SplitVote,
  splitVoteSides,
} from "../../shared/utils/split-votes";

const TITLE_ID = "factions-session";
const PICK_ID = "factions-sessions";

/** 初めから見せる数（ほかは畳む） */
const FIRST = 10;

export type VotedSession = CouncilSession & {
  slug: string;
  result: SessionResult;
};

type SplitBill = { bill: BillHeadline; result: string; sides: SplitVote };

const isPetition = ({ bill }: { bill: BillHeadline }) =>
  /請願/.test(bill.bill_number ?? "");

/** 「会派の賛否」のページの中身。1 つの定例会で、賛否が分かれた採決を会派ごとに見せる */
export async function FactionVotes({
  session,
  sessions,
}: {
  session: VotedSession;
  /** 賛否の記録がある回のすべて */
  sessions: readonly VotedSession[];
}) {
  const { slug, result } = session;
  const ids = result.results.flatMap((r) => r.bills);
  const [headlines, level] = await Promise.all([
    getBillHeadlines(ids.filter(isSplitVote)),
    getDifficultyLevel(),
  ]);
  const split = [...headlines.values()]
    .sort((a, b) =>
      (a.bill_number ?? "").localeCompare(b.bill_number ?? "", "ja", {
        numeric: true,
      })
    )
    .flatMap((bill): SplitBill[] => {
      const vote = lastMainVote(getBillVotes(bill.id));
      return vote
        ? [{ bill, result: voteHeadline(vote), sides: splitVoteSides(vote) }]
        : [];
    });
  const name = withWesternYear(session.name);
  return (
    // 回や説明の詳しさが変わったら作り直す（ふりがなが付いた文字は React が書き換えられない）
    <div key={`${slug}:${level}`} className="flex flex-col gap-6">
      <FoldMemory />
      <div className="flex flex-col gap-3">
        <h1 className="text-2xl font-bold">会派の賛否</h1>
        <p className="leading-relaxed">
          <Phrased text="会派は、考えの近い議員のグループです。本会議の採決で、どの会派が賛成し、どの会派が反対したかを、定例会ごとに見られます。" />
        </p>
      </div>

      <section
        aria-labelledby={TITLE_ID}
        className="flex flex-col gap-3 rounded-2xl border border-mirai-panel bg-white p-4"
      >
        <h2
          id={TITLE_ID}
          tabIndex={-1}
          className="text-lg font-bold outline-hidden"
        >
          <Phrased text={name} />
        </h2>
        <p className="leading-relaxed">
          <Phrased
            text={`賛否の分かる採決${result.voted}件のうち、${result.voted - result.split}件は全会一致で、${result.split}件は賛否が分かれました。`}
          />
        </p>
        <span aria-hidden="true">
          <SplitBar
            voted={result.voted}
            split={result.split}
            max={result.voted}
          />
        </span>
        <SplitLegend />
        <JumpBackLink targetId={PICK_ID} direction="down">
          ほかの定例会を選ぶ
        </JumpBackLink>
      </section>

      <SessionFactionSides
        slug={slug}
        factions={buildFactionSides(result.results, getBillVotes)}
        totalVotes={result.voted}
        listedIds={new Set(ids)}
        away
      />

      <SplitBills
        id="factions-bills"
        icon={Hand}
        heading="賛否が分かれた議案"
        bills={split.filter((b) => !isPetition(b))}
      />
      <SplitBills
        id="factions-petitions"
        icon={HandHelping}
        heading="賛否が分かれた請願"
        note="請願は、多くが委員会の報告（採択・不採択）に賛成か反対かで採決します。「不採択」に反対した会派は、採択を求めた会派です。"
        bills={split.filter(isPetition)}
      />

      <SessionPicker sessions={sessions} current={slug} />

      <FoldCard
        id="factions-notes"
        heading="この一覧の作り方"
        gist="もとの資料と、会派の名前"
      >
        <ul className="flex list-disc flex-col gap-1 pr-1 pl-6 text-sm leading-relaxed">
          <li>
            市会が公開している、令和2年9月からの賛否の一覧をもとにしています。議員ひとりずつの賛否は、議案のページから市の一覧（PDF）で見られます。
          </li>
          <li>
            会派の並びは、市の一覧の順です。名前や顔ぶれは時期によって変わるので、回をまたいだ合計は出していません。
          </li>
          <li>欠席した議員と、採決に加わらない議長は数えていません。</li>
          <li>議案の修正の動議などへの賛否は、議案のページに載せています。</li>
        </ul>
      </FoldCard>
      <TextLink href={routes.searchByKind("split")}>
        すべての回の、賛否が分かれた議案を見る
      </TextLink>

      <PageShareButton
        shareMessage={`${name}の会派の賛否｜${siteConfig.siteName}`}
        shareUrl={new URL(routes.factions(slug), env.webUrl).toString()}
      />
    </div>
  );
}

function SplitBills({
  id,
  icon,
  heading,
  note,
  bills,
}: {
  id: string;
  icon: typeof Hand;
  heading: string;
  note?: string;
  bills: readonly SplitBill[];
}) {
  if (bills.length === 0) return null;
  // 残りが 1 件だけなら、畳んでも短くならない
  const first = bills.length === FIRST + 1 ? bills.length : FIRST;
  const rest = bills.slice(first);
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <h2 id={id} className="text-lg font-bold">
        <IconLabel icon={icon}>{`${heading}（${bills.length}件）`}</IconLabel>
      </h2>
      <p className="text-sm">
        <Phrased
          text={`${note ?? ""}棒は、左の青が賛成、右のオレンジが反対の人数です。開くと、会派の名前が出ます。`}
        />
      </p>
      {bills.slice(0, first).map((b) => (
        <SplitCard key={b.bill.id} {...b} />
      ))}
      {rest.length > 0 && (
        <FoldCard
          id={`${id}-rest`}
          level={3}
          heading={`あと${rest.length}件`}
          gist="続きの採決"
        >
          {rest.map((b) => (
            <SplitCard key={b.bill.id} {...b} />
          ))}
        </FoldCard>
      )}
    </section>
  );
}

function SplitCard({ bill, result, sides }: SplitBill) {
  const total = sides.yes.people + sides.no.people;
  return (
    <details
      id={`split-${bill.id}`}
      className="break-inside-avoid rounded-2xl border border-mirai-panel bg-white"
    >
      <summary className={FOLD_SUMMARY_GIST_CLASS}>
        <h3 className="flex flex-col gap-0.5 text-base font-bold leading-snug">
          <span className="text-sm font-normal">{bill.bill_number}</span>
          <span data-difficulty-content>
            <Phrased text={bill.title} />
          </span>
        </h3>
        <span className="row-span-2">
          <FoldMark />
        </span>
        <span className="flex flex-col gap-1 self-stretch text-sm text-mirai-text">
          <span>
            <Phrased text={result} />
          </span>
          {/* 数は上の文にもあるので読み上げない。色だけでなく、すき間と並びでも分かる */}
          <span aria-hidden="true" className="flex h-3 w-full gap-1">
            <span
              className="rounded-l-full bg-vote-for [print-color-adjust:exact] forced-colors:bg-[CanvasText]"
              style={{ width: `${(sides.yes.people / total) * 100}%` }}
            />
            <span className="flex-1 rounded-r-full bg-vote-against [print-color-adjust:exact] forced-colors:border forced-colors:border-[CanvasText]" />
          </span>
        </span>
      </summary>
      <div className="flex flex-col gap-3 px-4 pb-4">
        {[
          { side: sides.yes, line: "border-vote-for" },
          { side: sides.no, line: "border-vote-against" },
        ].map(({ side, line }) => (
          <div key={side.label} className={`border-l-4 pl-3 ${line}`}>
            <p className="font-bold">
              <Phrased text={`${side.label}：${side.people}人`} />
            </p>
            <p className="text-sm leading-relaxed">
              <Phrased text={side.factions.join("、")} />
            </p>
          </div>
        ))}
        <Link
          href={`${routes.billDetail(bill.id)}` as Route}
          className={`flex min-h-12 items-center justify-between gap-3 rounded-xl px-3 py-2 font-bold ${PRESS_CLASS}`}
        >
          <span>
            <Phrased
              text={`この${isPetition({ bill }) ? "請願" : "議案"}の中身を見る`}
            />
          </span>
          <ArrowRight
            className="size-5 shrink-0 text-primary-accent"
            aria-hidden
          />
        </Link>
      </div>
    </details>
  );
}

/** 採決の数の棒。塗りは賛否が分かれた分、枠だけの所は全会一致 */
function SplitBar({
  voted,
  split,
  max,
}: {
  voted: number;
  split: number;
  max: number;
}) {
  return (
    <span
      className="flex h-3.5 overflow-hidden rounded-r-full border border-mirai-mark bg-white"
      style={{ width: `${(voted / max) * 100}%` }}
    >
      <span
        className="block h-full bg-mirai-mark [print-color-adjust:exact] forced-colors:bg-[CanvasText]"
        style={{ width: `${(split / voted) * 100}%` }}
      />
    </span>
  );
}

function SplitLegend() {
  return (
    <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
      <span className="flex items-center gap-1.5">
        <span
          aria-hidden="true"
          className="h-3.5 w-6 border border-mirai-mark bg-mirai-mark [print-color-adjust:exact] forced-colors:bg-[CanvasText]"
        />
        <span>賛否が分かれた</span>
      </span>
      <span className="flex items-center gap-1.5">
        <span
          aria-hidden="true"
          className="h-3.5 w-6 border border-mirai-mark bg-white"
        />
        <span>全会一致</span>
      </span>
    </p>
  );
}

/** 定例会を選ぶ。それぞれの採決の数を棒で見せ、いま見ている年だけ開く */
function SessionPicker({
  sessions,
  current,
}: {
  sessions: readonly VotedSession[];
  current: string;
}) {
  const bySlug = new Map(sessions.map((s) => [s.slug, s]));
  const max = Math.max(...sessions.map((s) => s.result.voted));
  return (
    <nav aria-labelledby={PICK_ID} className="flex flex-col gap-3 print:hidden">
      <h2
        id={PICK_ID}
        tabIndex={-1}
        className="text-lg font-bold outline-hidden"
      >
        <IconLabel icon={CalendarDays}>定例会を選ぶ</IconLabel>
      </h2>
      <SplitLegend />
      {groupSessionsByYear([...sessions]).map((group) => (
        <FoldCard
          key={group.year}
          id={`factions-${group.sessions[0].slug.slice(0, 3)}`}
          level={3}
          heading={withWesternYear(group.year)}
          gist={`${group.sessions.length}回`}
          open={group.sessions.some((s) => s.slug === current)}
        >
          <div role="list" className="flex flex-col gap-2">
            {group.sessions.map(({ slug, label }) => {
              const result = bySlug.get(slug)?.result;
              if (!result) return null;
              return (
                <div role="listitem" key={slug}>
                  <Link
                    href={`${routes.factions(slug)}` as Route}
                    aria-current={slug === current ? "page" : undefined}
                    className={`flex min-h-12 flex-col gap-1 rounded-xl px-3 py-2.5 ${
                      slug === current ? PRESS_SELECTED_CLASS : PRESS_CLASS
                    }`}
                  >
                    <span className="font-bold">{label}</span>
                    <span className="text-sm">
                      <Phrased
                        text={`採決${result.voted}件・分かれたのは${result.split}件`}
                      />
                    </span>
                    <span aria-hidden="true">
                      <SplitBar {...result} max={max} />
                    </span>
                  </Link>
                </div>
              );
            })}
          </div>
        </FoldCard>
      ))}
    </nav>
  );
}
