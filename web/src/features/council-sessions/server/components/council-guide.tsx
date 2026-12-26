import {
  ArrowRight,
  CalendarClock,
  FilePen,
  Hand,
  HandHelping,
  Landmark,
  type LucideIcon,
  MessagesSquare,
  Play,
  Search,
  Tv,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import { FOLD_SUMMARY_GIST_CLASS, FoldMark } from "@/components/fold-mark";
import { FoldMemory } from "@/components/fold-memory";
import { IconLabel } from "@/components/icon-label";
import { PRESS_CLASS } from "@/components/press-style";
import { getAllBillVotes } from "@/features/bills/server/loaders/get-bill-votes";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import { countVoteShare } from "../../shared/utils/vote-totals";
import { getPetitionResults } from "../loaders/get-session-results";
import { Mark, MarkLegend } from "./session-results-summary";

type Step = {
  icon: LucideIcon;
  /** どこですることか */
  place: string;
  title: string;
  text: string;
  /** 会議で使う言葉 */
  term?: string;
};

const BILL_STEPS: readonly Step[] = [
  {
    icon: FilePen,
    place: "市長・議員など",
    title: "議案を出す",
    text: "多くは市長が出します。議員や委員会が出すこともあります。予算を出せるのは市長だけです。",
  },
  {
    icon: Landmark,
    place: "本会議",
    title: "取り上げて、説明を聞く",
    text: "議員が全員で集まる会議です。議案の中身の説明を聞き、質問をします。",
    term: "上程・質疑",
  },
  {
    icon: MessagesSquare,
    place: "委員会",
    title: "くわしく話し合う",
    text: "分野ごとの委員会に預けて細かく調べ、結果を本会議に知らせます。預けずに、次へ進む議案もあります。",
    term: "付託・審査",
  },
  {
    icon: Hand,
    place: "本会議",
    title: "賛成か反対かで決める",
    text: "賛成が、出席した議員の半分より多ければ可決です。もっと多くの賛成が要るものもあります。",
    term: "討論・採決",
  },
  {
    icon: Play,
    place: "市内",
    title: "決まったことが始まる",
    text: "条例は、市民に知らせて（公布）から始まります（施行）。始まる日は、議案ごとに違います。",
  },
];

const PETITION_STEPS: readonly Step[] = [
  {
    icon: HandHelping,
    place: "市民など",
    title: "お願いを文書で出す",
    text: "市会議員1人以上の紹介が要ります。紹介の要らない「陳情」という出し方もあります。",
    term: "請願",
  },
  {
    icon: MessagesSquare,
    place: "委員会",
    title: "話し合う",
    text: "お願いの中身を調べます。",
    term: "審査",
  },
  {
    icon: Hand,
    place: "本会議",
    title: "受け入れるかを決める",
    text: "受け入れることを採択、受け入れないことを不採択と言います。",
    term: "採択・不採択",
  },
];

/** 議員の数と委員会の数は条例などで決まり、変わることがある（変わったら下の「確かめた」年月も直す） */
const FIGURES = [
  {
    icon: UsersRound,
    label: "議員",
    figure: "86人",
    note: "18の区ごとに選挙で選びます",
  },
  {
    icon: MessagesSquare,
    label: "常任委員会",
    figure: "8つ",
    note: "福祉・教育など分野ごと",
  },
  {
    icon: CalendarClock,
    label: "定例会",
    figure: "年4回",
    note: "決まって開く市会",
  },
];

/** 「議案が決まるまで」のページの中身。上から下へ、絵と線で順番を見せる */
export function CouncilGuide() {
  return (
    <div className="flex flex-col gap-6">
      <FoldMemory />
      <div className="flex flex-col gap-3">
        <h1 className="text-2xl font-bold">議案が決まるまで</h1>
        <p className="leading-relaxed">
          <Phrased text="市のきまりや予算は、市会で話し合って決めます。その順番です。" />
        </p>
      </div>

      <section className="rounded-2xl border border-mirai-panel bg-white p-4 md:p-6">
        <h2 className="sr-only">議案の流れ</h2>
        <Steps steps={BILL_STEPS} />
      </section>

      <section
        aria-labelledby="guide-figures"
        className="flex break-inside-avoid flex-col gap-3 rounded-2xl border border-mirai-panel bg-white p-4 md:p-6"
      >
        <h2 id="guide-figures" className="text-lg font-bold">
          数で見る市会
        </h2>
        <dl className="grid grid-cols-3 gap-2 big-text:grid-cols-1">
          {FIGURES.map(({ icon: Icon, label, figure, note }) => (
            <div
              key={label}
              className="flex flex-col items-center gap-1 text-center"
            >
              <dt className="flex flex-col items-center gap-1 text-sm font-bold">
                <Icon className="size-7 text-primary-accent" aria-hidden />
                <span>{label}</span>
              </dt>
              <dd className="text-xl font-bold">{figure}</dd>
              <dd className="text-sm leading-snug">
                <Phrased text={note} />
              </dd>
            </div>
          ))}
        </dl>
        <p className="text-sm text-mirai-text-secondary">
          <Phrased text="2026年12月に、市会のページで確かめた数です。" />
        </p>
      </section>

      <VoteShare />

      <details
        id="guide-petition"
        className="rounded-2xl border border-mirai-panel bg-white"
      >
        <summary className={FOLD_SUMMARY_GIST_CLASS}>
          <h2 className="text-lg font-bold">
            <IconLabel icon={HandHelping}>市民がお願いを出すとき</IconLabel>
          </h2>
          <span className="row-span-2">
            <FoldMark />
          </span>
          <span className="text-sm text-mirai-text">
            <Phrased text="「請願」の流れ" />
          </span>
        </summary>
        <div className="flex flex-col gap-4 px-4 pb-4">
          <Steps steps={PETITION_STEPS} />
          <PetitionResults />
          <GuideLink
            href={routes.petitions()}
            icon={Search}
            label="これまでの請願を見る"
          />
        </div>
      </details>

      <nav aria-label="もっと知る" className="flex flex-col gap-2">
        <h2 className="text-lg font-bold">もっと知る</h2>
        <GuideLink
          href={routes.schedule()}
          icon={CalendarClock}
          label="次の本会議の日を見る"
        />
        <GuideLink
          href={routes.watchCouncil()}
          icon={Tv}
          label="本会議を見る方法"
        />
      </nav>
    </div>
  );
}

/** 本会議の採決が全会一致だったかを、100 件にちぢめた印で見せる */
function VoteShare() {
  const { voted, split, splitPer100 } = countVoteShare(getAllBillVotes());
  return (
    <section
      aria-labelledby="guide-votes"
      className="flex break-inside-avoid flex-col gap-3 rounded-2xl border border-mirai-panel bg-white p-4 md:p-6"
    >
      <h2 id="guide-votes" className="text-lg font-bold">
        <Phrased text="賛否がそろう議案は、どのくらい？" />
      </h2>
      <p className="leading-relaxed">
        <Phrased
          text={`議案100件あたりにすると、全会一致が${100 - splitPer100}件、そうでないものが${splitPer100}件です。`}
        />
      </p>
      <div
        aria-hidden="true"
        className="grid w-fit grid-cols-10 gap-2 md:grid-cols-20"
      >
        {Array.from({ length: 100 }, (_, i) => (
          <Mark key={`mark-${i + 1}`} split={i >= 100 - splitPer100} />
        ))}
      </div>
      <div className="flex flex-col gap-1.5 text-sm text-mirai-text">
        <MarkLegend otherLabel="全会一致の議案" />
        <p>
          <Phrased
            text={`会派ごとの賛否の記録がある、令和2年9月からの${voted.toLocaleString()}件を数えました。反対があったのは${split.toLocaleString()}件です。請願は入れていません。`}
          />
        </p>
      </div>
      <GuideLink
        href={routes.searchByKind("split")}
        icon={Hand}
        label="賛否が分かれた議案と請願を見る"
      />
      <GuideLink
        href={routes.factions()}
        icon={UsersRound}
        label="会派ごとの賛否を、定例会ごとに見る"
      />
    </section>
  );
}

/** これまでの請願の結果。棒は同じ物差し */
function PetitionResults() {
  const rows = getPetitionResults();
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <section className="flex break-inside-avoid flex-col gap-2">
      <h3 className="font-bold">これまでの請願の結果</h3>
      <dl className="flex flex-col gap-2">
        {rows.map(({ label, count }) => (
          <div key={label} className="flex flex-wrap justify-between gap-x-3">
            <dt>{label}</dt>
            <dd className="font-bold">{`${count.toLocaleString()}件`}</dd>
            {/* dl の中には dt と dd しか置けない */}
            <dd aria-hidden="true" className="mt-1 h-3 w-full">
              <span
                className="block h-full rounded-r-full bg-mirai-mark [print-color-adjust:exact] forced-colors:bg-[CanvasText]"
                style={{ width: `${Math.max((count / max) * 100, 1)}%` }}
              />
            </dd>
          </div>
        ))}
      </dl>
      <p className="text-sm text-mirai-text-secondary">
        <Phrased text="令和元年からの、結果が出た請願を数えました。" />
      </p>
    </section>
  );
}

function Steps({ steps }: { steps: readonly Step[] }) {
  return (
    <ol className="flex flex-col">
      {steps.map(({ icon: Icon, place, title, text, term }, i) => (
        <li
          key={title}
          className="relative flex break-inside-avoid gap-4 pb-6 last:pb-0"
        >
          {/* 次の段へつなぐ線 */}
          {i < steps.length - 1 && (
            <span
              aria-hidden="true"
              className="absolute top-14 bottom-0 left-[1.6875rem] w-0.5 bg-mirai-mark [print-color-adjust:exact]"
            />
          )}
          <span
            aria-hidden="true"
            className="flex size-14 shrink-0 items-center justify-center rounded-full border-2 border-mirai-mark bg-white"
          >
            <Icon className="size-7 text-primary-accent" aria-hidden />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <p className="text-sm font-bold text-primary-accent">
              {`${i + 1}　${place}`}
            </p>
            <h3 className="text-lg font-bold leading-snug">
              <Phrased text={title} />
            </h3>
            <p className="leading-relaxed">
              <Phrased text={text} />
            </p>
            {term && (
              <p className="text-sm text-mirai-text-secondary">
                <Phrased text={`会議の言葉では「${term}」`} />
              </p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}

function GuideLink({
  href,
  icon,
  label,
}: {
  href: `/${string}`;
  icon: LucideIcon;
  label: string;
}) {
  return (
    <Link
      href={href as never}
      className={`flex min-h-12 items-center justify-between gap-2 rounded-2xl px-4 py-3 text-base font-bold ${PRESS_CLASS}`}
    >
      <IconLabel icon={icon}>
        <Phrased text={label} />
      </IconLabel>
      <ArrowRight className="size-5 shrink-0 text-primary-accent" aria-hidden />
    </Link>
  );
}
