import {
  CalendarDays,
  Hand,
  HandHelping,
  type LucideIcon,
  Users,
} from "lucide-react";
import type { Route } from "next";
import { FoldCard } from "@/components/fold-card";
import { FoldGroup } from "@/components/fold-group";
import { FOLD_SUMMARY_CLASS, FoldMark } from "@/components/fold-mark";
import { FoldMemory } from "@/components/fold-memory";
import { IconLabel } from "@/components/icon-label";
import { JumpBackLink } from "@/components/jump-back-link";
import { PageBody } from "@/components/layouts/page-body";
import Link from "@/components/link";
import { PRESS_CLASS, PRESS_SELECTED_CLASS } from "@/components/press-style";
import { RowArrow } from "@/components/row-arrow";
import { TextLink } from "@/components/text-link";
import { getDifficultyLevel } from "@/features/bill-difficulty/server/loaders/get-difficulty-level";
import { PageShare } from "@/features/bills/server/components/share/page-share";
import { getBillHeadlines } from "@/features/bills/server/loaders/get-bill-headlines";
import {
  getBillVotes,
  isSplitVote,
} from "@/features/bills/server/loaders/get-bill-votes";
import type { BillHeadline } from "@/features/bills/server/repositories/bill-repository";
import type { BillVote } from "@/features/bills/shared/types/bill-vote";
import { voteHeadline } from "@/features/bills/shared/utils/bill-vote-summary";
import type { CouncilSession } from "@/features/council-sessions/shared/types";
import type { SessionResult } from "@/features/council-sessions/shared/types/session-result";
import {
  buildFactionSides,
  type FactionSides,
  factionNameLabel,
  factionSidesLabel,
  sameSideNames,
} from "@/features/council-sessions/shared/utils/faction-sides";
import {
  groupSessionsByYear,
  withWesternYear,
} from "@/features/council-sessions/shared/utils/group-sessions-by-year";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import { crawlRel } from "@/lib/seo/crawl-rules";
import { compareJaNumeric } from "@/lib/utils/compare-ja";
import { FactionCells } from "../../client/components/faction-cells";
import { buildFactionCells } from "../../shared/utils/faction-cells";
import { lastMainVote } from "../../shared/utils/split-votes";
import { groupVotes, type VoteGroup } from "../../shared/utils/vote-groups";

const TITLE_ID = "factions-session";
const PICK_ID = "factions-sessions";

/** 1 つの分かれ方で、初めから見せる議案の数（ほかは畳む） */
const FIRST = 2;

export type VotedSession = CouncilSession & {
  slug: string;
  result: SessionResult;
};

type SplitBill = { bill: BillHeadline; vote: BillVote };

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
    .sort((a, b) => compareJaNumeric(a.bill_number ?? "", b.bill_number ?? ""))
    .flatMap((bill): SplitBill[] => {
      const vote = lastMainVote(getBillVotes(bill.id));
      return vote ? [{ bill, vote }] : [];
    });
  const name = withWesternYear(session.name);
  return (
    // 回や説明の詳しさが変わったら作り直す（ふりがなが付いた文字は React が書き換えられない）
    <PageBody
      key={`${slug}:${level}`}
      end={
        <>
          <PageShare
            message={`${name}の会派の賛否`}
            path={routes.factions(slug)}
          />
          <FoldCard
            id="factions-notes"
            heading="この一覧の作り方"
            level={3}
            size="lg"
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
              <li>
                議案の修正の動議などへの賛否は、議案のページに載せています。
              </li>
            </ul>
          </FoldCard>
        </>
      }
    >
      <div className="flex flex-col gap-6">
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

        <FactionRows
          slug={slug}
          factions={buildFactionSides(result.results, getBillVotes)}
          totalVotes={result.voted}
          votes={split.map((b) => b.vote)}
        />

        {/* 議案と請願で、会派の見え方が片寄らないように、同じ形で畳む */}
        {split.length > 0 && (
          <FoldGroup>
            <SplitFold
              id="factions-bills"
              icon={Hand}
              heading="賛否が分かれた議案"
              bills={split.filter((b) => !isPetition(b))}
            />
            <SplitFold
              id="factions-petitions"
              icon={HandHelping}
              heading="賛否が分かれた請願"
              lead="請願は、多くが委員会の報告（採択・不採択）に賛成か反対かで採決します。「不採択」に反対した会派は、採択を求めた会派です。"
              bills={split.filter(isPetition)}
            />
          </FoldGroup>
        )}

        <SessionPicker sessions={sessions} current={slug} />

        <TextLink href={routes.searchByKind("split")}>
          すべての回の、賛否が分かれた議案を見る
        </TextLink>
      </div>
    </PageBody>
  );
}

/** 賛否が分かれた議案（か請願）。会派の分かれ方が同じ採決を、1 つの欄にまとめる（先に出された順） */
function SplitFold({
  id,
  icon,
  heading,
  lead = "",
  bills,
}: {
  id: string;
  icon: LucideIcon;
  heading: string;
  lead?: string;
  bills: readonly SplitBill[];
}) {
  if (bills.length === 0) return null;
  const groups = groupVotes(bills);
  return (
    <FoldCard
      id={id}
      icon={icon}
      heading={`${heading}（${bills.length}件）`}
      gist={`会派の分かれ方は${groups.length}通り`}
    >
      <p className="px-1 text-sm leading-relaxed">
        <Phrased
          text={`${lead}会派の分かれ方が同じものは、1つの欄にまとめています。棒は、左の青が賛成、右のオレンジが反対の人数です。`}
        />
      </p>
      {groups.map(({ key, ...group }) => (
        <GroupCard
          key={key}
          id={`${id}-${group.items[0].bill.id}`}
          {...group}
        />
      ))}
    </FoldCard>
  );
}

/** 賛否の分かれ方が同じ議案の欄 */
function GroupCard({
  id,
  minorityLabel,
  minority,
  majority,
  sides,
  yesPeople,
  noPeople,
  minorityVaries,
  majorityVaries,
  othersNote,
  items,
}: Omit<VoteGroup<SplitBill>, "key"> & { id: string }) {
  const total = sides.yes.people + sides.no.people;
  // 残りが 1 件だけなら、畳んでも短くならない
  const first = items.length === FIRST + 1 ? items.length : FIRST;
  const rest = items.slice(first);
  const peopleVary = `${yesPeople}${noPeople}`.includes("〜");
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-mirai-panel bg-white p-4">
      <h3 className="flex flex-col gap-0.5 leading-snug">
        <span className="text-sm font-normal">{minorityLabel}</span>
        <span className="text-base font-bold">
          <Phrased text={minority.factions.join("、")} />
        </span>
      </h3>
      {/* 数は下の文にもあるので読み上げない。色だけでなく、すき間と並びでも分かる */}
      <span aria-hidden="true" className="flex h-3 w-full gap-1">
        <span
          className="rounded-l-full bg-vote-for [print-color-adjust:exact] forced-colors:bg-[CanvasText]"
          style={{ width: `${(sides.yes.people / total) * 100}%` }}
        />
        <span className="flex-1 rounded-r-full bg-vote-against [print-color-adjust:exact] forced-colors:border forced-colors:border-[CanvasText]" />
      </span>
      <p className="text-sm">
        <Phrased
          text={`${sides.yes.label}${yesPeople}人・反対${noPeople}人${minorityVaries ? "（会派の人数は、議案によって少し違います）" : ""}`}
        />
      </p>
      <BillLinks items={items.slice(0, first)} withPeople={peopleVary} />
      <details id={id}>
        <summary className={FOLD_SUMMARY_CLASS}>
          <span>
            <Phrased
              text={
                rest.length > 0
                  ? `あと${rest.length}件（${othersNote}）`
                  : othersNote
              }
            />
          </span>
          <FoldMark />
        </summary>
        <div className="flex flex-col gap-3">
          <BillLinks items={rest} withPeople={peopleVary} />
          <p className="text-sm leading-relaxed">
            <Phrased
              text={`${minority === sides.no ? sides.yes.label : "反対"}した会派：${majority.factions.join("、")}${majorityVaries ? "。人数は、議案によって少し違います" : ""}`}
            />
          </p>
        </div>
      </details>
    </div>
  );
}

function BillLinks({
  items,
  withPeople,
}: {
  items: readonly SplitBill[];
  /** 人数も書くか（欄の上の人数と違う採決があるとき） */
  withPeople: boolean;
}) {
  if (items.length === 0) return null;
  return (
    <div role="list" className="flex flex-col gap-2">
      {items.map(({ bill, vote }) => (
        <div role="listitem" key={bill.id} className="break-inside-avoid">
          <Link
            href={`${routes.billDetail(bill.id)}` as Route}
            className={`flex min-h-12 items-center gap-3 rounded-xl px-3 py-2 ${PRESS_CLASS}`}
          >
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-sm">
                <Phrased
                  text={`${bill.bill_number}・${withPeople ? voteHeadline(vote) : vote.result}`}
                />
              </span>
              <span data-difficulty-content className="font-bold leading-snug">
                <Phrased text={bill.title} />
              </span>
            </span>
            <RowArrow />
          </Link>
        </div>
      ))}
    </div>
  );
}

/** 会派ごとの行。賛否が分かれた採決を四角で並べ、決まった結果と違う側だったものを塗る */
function FactionRows({
  slug,
  factions,
  totalVotes,
  votes,
}: {
  slug: string;
  factions: readonly FactionSides[];
  totalVotes: number;
  votes: readonly BillVote[];
}) {
  const others = factions.filter((f) => f.otherSide.length > 0);
  const same = factions.filter((f) => f.otherSide.length === 0 && f.voted > 0);
  if (others.length === 0) return null;
  const cells = buildFactionCells(votes);
  const all = others.map((f) => cells.get(f.name) ?? "").join("");
  const legend = [
    { cell: "o", text: "決まった結果と違う側" },
    { cell: "p", text: "一部の議員だけ違う側" },
    { cell: "s", text: "同じ側" },
    { cell: "-", text: "加わらなかった" },
  ].filter(({ cell }) => all.includes(cell));
  return (
    <FoldCard
      id="factions-rows"
      icon={Users}
      heading="会派ごとに見る"
      gist="四角1つが、賛否の分かれた採決1件。議案の番号の順です"
      open
    >
      <div role="list" className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {legend.map(({ cell, text }) => (
          <div role="listitem" key={cell} className="flex items-center gap-1.5">
            <FactionCells cells={cell} />
            <span>{text}</span>
          </div>
        ))}
      </div>
      <p className="text-sm leading-relaxed">
        <Phrased text="どの会派も、同じ位置の四角が同じ採決です。「違う側」は、可決した議案に反対した、不採択の請願の採択を求めた、などです。会派を押すと、その議案の一覧へ移ります。" />
      </p>
      <div role="list" className="flex flex-col gap-2">
        {others.map((f) => (
          <div role="listitem" key={f.name} className="break-inside-avoid">
            <Link
              href={routes.sessionBillsByFaction(slug, f.name)}
              rel={crawlRel(routes.sessionBillsByFaction(slug, f.name))}
              className={`flex min-h-12 items-center gap-2 rounded-xl px-3 py-2.5 ${PRESS_CLASS}`}
            >
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="font-bold">
                  <Phrased text={factionNameLabel(f)} />
                </span>
                <span className="text-sm">
                  <Phrased text={factionSidesLabel(f)} />
                </span>
                <FactionCells cells={cells.get(f.name) ?? ""} />
              </span>
              <RowArrow />
            </Link>
          </div>
        ))}
      </div>
      {same.length > 0 && (
        <p className="text-sm leading-relaxed">
          <Phrased
            text={`加わった採決のすべてで、決まった結果と同じ側だった会派：${sameSideNames(same, totalVotes)}`}
          />
        </p>
      )}
    </FoldCard>
  );
}

/** 採決の数の棒。塗りは賛否が分かれた分、枠だけの所は全会一致 */
function SplitBar({
  voted,
  split,
  max,
  selected = false,
}: {
  voted: number;
  split: number;
  max: number;
  /** 濃い青の地に置くか（同じ青だと塗りが見えないので、白で描く） */
  selected?: boolean;
}) {
  return (
    <span
      className={`flex h-3.5 overflow-hidden rounded-r-full border ${selected ? "border-current" : "border-mirai-mark bg-white"}`}
      style={{ width: `${(voted / max) * 100}%` }}
    >
      <span
        className={`block h-full [print-color-adjust:exact] forced-colors:bg-[CanvasText] ${selected ? "bg-current" : "bg-mirai-mark"}`}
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

/** 定例会を選ぶ。それぞれの採決の数を棒で見せ、いま見ている年だけを出し、ほかの年は畳む */
function SessionPicker({
  sessions,
  current,
}: {
  sessions: readonly VotedSession[];
  current: string;
}) {
  const bySlug = new Map(sessions.map((s) => [s.slug, s]));
  const max = Math.max(...sessions.map((s) => s.result.voted));
  const years = groupSessionsByYear([...sessions]);
  const now = years.find((y) => y.sessions.some((s) => s.slug === current));
  const others = years.filter((y) => y !== now);
  const card = (group: (typeof years)[number]) => (
    <FoldCard
      key={group.year}
      id={`factions-${group.sessions[0].slug.slice(0, 3)}`}
      level={3}
      heading={withWesternYear(group.year)}
      gist={`${group.sessions.length}回`}
      open={group === now}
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
                  <SplitBar {...result} max={max} selected={slug === current} />
                </span>
              </Link>
            </div>
          );
        })}
      </div>
    </FoldCard>
  );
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
      <FoldGroup>
        {now && card(now)}
        {others.length > 0 && (
          <FoldCard
            id="factions-other-years"
            level={3}
            heading="ほかの年の定例会"
            gist={`${others[others.length - 1].year}から${others[0].year}まで`}
          >
            <FoldGroup>{others.map(card)}</FoldGroup>
          </FoldCard>
        )}
      </FoldGroup>
    </nav>
  );
}
