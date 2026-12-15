import { ExternalLink } from "lucide-react";
import { Phrased } from "@/lib/phrase/phrased";
import { CITY_SCHEDULE_URL } from "../../shared/constants";
import {
  buildScheduleView,
  type DayState,
  type ScheduleSessionView,
} from "../../shared/utils/council-schedule";
import {
  formatSessionPeriod,
  todayInJapan,
} from "../../shared/utils/session-period";
import { getUpcomingSessions } from "../loaders/get-council-schedule";

const STATUS_LABEL: Record<ScheduleSessionView["status"], string> = {
  upcoming: "これから",
  open: "開会中",
  closed: "終わりました",
};

/** 日付の前の点（済んだ日は灰色・今日は塗り・これからは枠だけ） */
const DOT_CLASS: Record<DayState, string> = {
  past: "bg-gray-300",
  today: "bg-primary-accent ring-4 ring-primary",
  future: "border-2 border-primary-accent bg-white",
};

/** 本会議でよく出てくることば */
const GLOSSARY: { term: string; text: string }[] = [
  {
    term: "本会議",
    text: "議員の全員でつくる会議です。議案を認めるかどうかは、ここで決まります。",
  },
  {
    term: "（第1日）など",
    text: "その定例会で何回目の本会議かを表します。会期の何日目かではありません。",
  },
  { term: "会期決定", text: "その定例会を何日まで開くかを決めます。" },
  { term: "上程", text: "議案を本会議で取り上げることです。" },
  {
    term: "説明",
    text: "議案を出した市長などが、議案の中身を説明することです。",
  },
  {
    term: "質疑",
    text: "議員が、議案を出した市長などに、議案の中身をたずねることです。予算について行うものを、予算代表質疑・予算関連質疑と呼びます。",
  },
  {
    term: "付託",
    text: "議案を委員会に預けて、くわしく話し合ってもらうことです。分野ごとの常任委員会のほか、予算や決算のために特別委員会を作ることもあります。",
  },
  {
    term: "議決",
    text: "議案を認めるかどうか（可決・否決など）を、本会議で決めることです。決算は「認定」するかどうかを決めます。",
  },
  {
    term: "追加議案",
    text: "会期の途中で、あとから出された議案です。",
  },
  {
    term: "一般質問",
    text: "議案に限らず、市の仕事について、議員が市長などに質問することです。",
  },
];

function SessionSchedule({ session }: { session: ScheduleSessionView }) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl bg-white p-5">
      <div className="flex flex-col gap-1">
        <h2 className="flex flex-wrap items-center gap-2 text-lg font-bold text-black">
          {session.name}
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-bold ${
              session.status === "open"
                ? "bg-primary text-primary-foreground"
                : "bg-mirai-surface-light text-mirai-text"
            }`}
          >
            {STATUS_LABEL[session.status]}
          </span>
        </h2>
        <p className="text-sm text-mirai-text">
          {session.periodUnknown
            ? "会期の終わりは、まだ載っていません"
            : `会期：${formatSessionPeriod(session.start, session.end)}`}
        </p>
      </div>
      <ol className="flex flex-col">
        {session.days.map((day, i) => (
          <li key={day.date} className="relative flex gap-3 pb-4 last:pb-0">
            {/* 日と日を結ぶ線 */}
            {i < session.days.length - 1 && (
              <span
                aria-hidden="true"
                className="absolute top-4 bottom-0 left-[7px] w-0.5 bg-gray-300"
              />
            )}
            <span
              aria-hidden="true"
              className={`relative mt-1 h-4 w-4 shrink-0 rounded-full ${DOT_CLASS[day.state]}`}
            />
            <div
              className={`flex flex-col gap-0.5 ${day.state === "past" ? "text-mirai-text-muted" : "text-black"}`}
            >
              <p className="font-bold">
                {day.dateLabel}
                {day.state === "today" && (
                  <span className="ml-2 text-sm text-primary-accent">今日</span>
                )}
                {day.state === "past" && (
                  <span className="sr-only">（済み）</span>
                )}
              </p>
              {day.items.map((item, k) => (
                <p
                  // 同じ日に同じ名前の本会議が並ぶこともあるので、順番も混ぜる
                  key={`${k}-${item.label}`}
                  className="text-sm leading-relaxed"
                >
                  {/* 時刻が無いのは、前の本会議に続けて開くもの */}
                  <span className="mr-2">{item.time ?? "続けて"}</span>
                  <Phrased text={item.label} />
                </p>
              ))}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** 今の回と次の回の本会議の日程（市会のページから毎日取り込んだもの） */
export async function CouncilSchedule() {
  const sessions = buildScheduleView(
    await getUpcomingSessions(),
    todayInJapan()
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-[1.375rem] font-bold text-black leading-[1.48]">
          定例会の日程
        </h1>
        <p className="text-sm text-mirai-text">
          <Phrased text="今の定例会と次の定例会の、本会議の日付です。委員会の日程は載せていません。" />
        </p>
      </div>

      {sessions.length === 0 ? (
        <p className="rounded-2xl bg-white p-5 text-mirai-text">
          <Phrased text="次の定例会の日程は、このサイトにはまだ載っていません。最新の予定は、下の市のサイトのページで見られます。" />
        </p>
      ) : (
        sessions.map((s) => <SessionSchedule key={s.slug} session={s} />)
      )}

      <details className="rounded-2xl bg-white px-4 py-3 text-sm leading-relaxed text-black">
        <summary className="cursor-pointer select-none py-1 font-bold text-primary-accent">
          ことばの説明
        </summary>
        <dl className="mt-2 flex flex-col gap-2">
          {GLOSSARY.map((g) => (
            <div key={g.term}>
              <dt className="font-bold">{g.term}</dt>
              <dd>
                <Phrased text={g.text} />
              </dd>
            </div>
          ))}
        </dl>
      </details>

      <p className="text-sm text-mirai-text">
        日程は変わることがあります。委員会の日程や最新の予定は、
        <a
          href={CITY_SCHEDULE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium underline"
        >
          横浜市会の「定例会・委員会の予定」のページ（市のサイト）
          <ExternalLink className="ml-0.5 inline h-3 w-3 align-baseline" />
        </a>
        で見られます。
      </p>
    </div>
  );
}
