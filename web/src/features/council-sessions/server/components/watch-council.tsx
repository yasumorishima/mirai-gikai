import { Building2, ExternalLink, MonitorPlay, Tv } from "lucide-react";
import { FOLD_SUMMARY_CLASS, FoldMark } from "@/components/fold-mark";
import { IconLabel } from "@/components/icon-label";
import { PRESS_CLASS } from "@/components/press-style";
import { NewTabNote } from "@/components/ui/new-tab-note";
import { Phrased } from "@/lib/phrase/phrased";
import { WATCH_COUNCIL_ANCHOR } from "@/lib/routes";
import { CITY_VISIT_URL, COUNCIL_VIDEO_URL } from "../../shared/constants";

/** 市会の「市会の傍聴」のページにある事実（2026年12月に確かめた） */
const VISIT_STEPS = [
  "だれでも見られます。申し込みは要りません（先着順）。",
  "市会議事堂の3階で受け付けます。紙に住所と名前を書いて、傍聴券を受け取ります。",
  "受付は、始まる30分前からです。その前に、1時間前くらいから整理券が配られます。",
];

const SUPPORTS: { term: string; text: string }[] = [
  {
    term: "手話通訳・要約筆記",
    text: "希望すると、市が通訳の人を手配します（手配できないこともあります）。見に行く日の7日前（土日・祝日を除く）までが目安です。過ぎていても、市の議会局に相談できます。",
  },
  {
    term: "発言の文字表示",
    text: "話している内容が、会場の画面に文字で出ます。手元で見られるタブレットも、受付で借りられます（本会議は2台・先着順）。",
  },
  {
    term: "車いすの席",
    text: "本会議の傍聴席に、8席分あります。",
  },
  {
    term: "子どもと一緒の部屋",
    text: "乳幼児・児童と、その保護者などが使える「親子傍聴室」が2部屋あります。受付で申し出ます（先着順）。",
  },
];

function OutLink({ href, label }: { href: string; label: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`flex min-h-12 items-center justify-between gap-3 rounded-xl px-4 py-2 font-bold ${PRESS_CLASS}`}
    >
      <span>
        <Phrased text={label} />
        <NewTabNote />
      </span>
      <ExternalLink className="size-5 shrink-0" aria-hidden />
    </a>
  );
}

/** 本会議を見る方法（インターネット中継と、市会議事堂での傍聴） */
export function WatchCouncil() {
  return (
    <section
      aria-labelledby={WATCH_COUNCIL_ANCHOR}
      className="flex flex-col gap-5 rounded-2xl border border-mirai-panel bg-white p-5 text-sm leading-relaxed text-black"
    >
      <h2 id={WATCH_COUNCIL_ANCHOR} className="text-lg font-bold">
        <IconLabel icon={Tv}>本会議を見るには</IconLabel>
      </h2>

      <div className="flex flex-col gap-2">
        <h3 className="text-base font-bold">
          <IconLabel icon={MonitorPlay}>家で見る</IconLabel>
        </h3>
        <p>
          <Phrased text="インターネットで生中継されます。過ぎた会議の録画も見られます。" />
        </p>
        <OutLink
          href={COUNCIL_VIDEO_URL}
          label="市会の中継・録画を見る（市会のサイト）"
        />
      </div>

      <div className="flex flex-col gap-2">
        <h3 className="text-base font-bold">
          <IconLabel icon={Building2}>市会議事堂で見る（傍聴）</IconLabel>
        </h3>
        <ul className="list-disc space-y-1 pl-5">
          {VISIT_STEPS.map((text) => (
            <li key={text}>
              <Phrased text={text} />
            </li>
          ))}
        </ul>
        <details>
          <summary className={FOLD_SUMMARY_CLASS}>
            <span>
              <Phrased text="手話通訳・文字表示・車いすの席など" />
            </span>
            <FoldMark />
          </summary>
          <dl className="mb-3 flex flex-col gap-2">
            {SUPPORTS.map((s) => (
              <div key={s.term}>
                <dt className="font-bold">{s.term}</dt>
                <dd>
                  <Phrased text={s.text} />
                </dd>
              </div>
            ))}
          </dl>
        </details>
        <p className="text-mirai-text">
          <Phrased text="2026年12月に市のページで確かめた内容です。変わることがあるので、行く前に市のページを見てください。" />
        </p>
        <OutLink
          href={CITY_VISIT_URL}
          label="傍聴のくわしい案内を見る（市のサイト）"
        />
      </div>
    </section>
  );
}
