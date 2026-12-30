import {
  BookOpen,
  CalendarDays,
  CalendarPlus,
  ExternalLink,
} from "lucide-react";
import { unstable_rethrow } from "next/navigation";
import { FoldCard } from "@/components/fold-card";
import { FOLD_SUMMARY_CLASS, FoldMark } from "@/components/fold-mark";
import { FoldMemory } from "@/components/fold-memory";
import { IconLabel } from "@/components/icon-label";
import { KeyMark } from "@/components/key-mark";
import { PRESS_CLASS } from "@/components/press-style";
import { NewTabNote } from "@/components/ui/new-tab-note";
import { siteConfig } from "@/config/site.config";
import { withWesternYear } from "@/features/council-sessions/shared/utils/group-sessions-by-year";
import { findCouncilWord } from "@/features/words/shared/utils/find-council-word";
import { env } from "@/lib/env";
import { Phrased } from "@/lib/phrase/phrased";
import {
  plenaryCalendarPath,
  routes,
  scheduleSessionAnchor,
} from "@/lib/routes";
import { CITY_SCHEDULE_URL } from "../../shared/constants";
import {
  buildScheduleView,
  type DayState,
  findNextPlenary,
  type NextPlenary,
  type ScheduleSessionView,
  slugToLookUp,
} from "../../shared/utils/council-schedule";
import {
  googleCalendarUrl,
  hasComingDays,
} from "../../shared/utils/plenary-calendar";
import {
  formatSessionPeriod,
  sessionStatus,
  todayInJapan,
} from "../../shared/utils/session-period";
import { getUpcomingSessions } from "../loaders/get-council-schedule";
import { getCouncilSessionBySlug } from "../loaders/get-council-session-by-slug";
import { WatchCouncil } from "./watch-council";

const STATUS_LABEL: Record<ScheduleSessionView["status"], string> = {
  upcoming: "これから",
  open: "開会中",
  closed: "終わりました",
};

/** 日付の前の点（済んだ日は灰色・今日は塗り・これからは枠だけ） */
const DOT_CLASS: Record<DayState, string> = {
  past: "bg-gray-300 forced-colors:bg-[GrayText]",
  today:
    "bg-primary-accent ring-4 ring-primary forced-colors:bg-[Highlight] forced-colors:border-2",
  future: "border-2 border-primary-accent bg-white",
};

/** 本会議でよく出てくることば（説明は「市会のことば」と同じもの） */
const councilTerms = (...words: string[]) =>
  words.flatMap((term) => {
    const found = findCouncilWord(term);
    return found ? { term, text: found.text } : [];
  });
const GLOSSARY: { term: string; text: string }[] = [
  ...councilTerms("本会議"),
  {
    term: "（第1日）など",
    text: "その定例会で何回目の本会議かを表します。会期の何日目かではありません。",
  },
  ...councilTerms("会期決定", "上程"),
  {
    term: "説明",
    text: "議案を出した市長などが、議案の中身を説明することです。",
  },
  ...councilTerms("質疑", "付託", "議決", "追加議案", "一般質問"),
];

/** 回の名前と状態（畳んだ回では summary の中に置くので、見出し1つだけにする） */
function SessionTitle({
  name,
  status,
}: {
  name: string;
  status: ScheduleSessionView["status"];
}) {
  return (
    <h2 className="flex flex-wrap items-center gap-2 text-lg font-bold text-black">
      <span>
        <Phrased text={withWesternYear(name)} />
      </span>
      <span
        className={`rounded-full px-2 py-0.5 text-xs font-bold ${
          status === "open"
            ? "bg-primary text-primary-foreground"
            : "bg-mirai-surface-light text-mirai-text"
        }`}
      >
        {STATUS_LABEL[status]}
      </span>
    </h2>
  );
}

function DayList({ session }: { session: ScheduleSessionView }) {
  return (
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
  );
}

/** これからの本会議の日を、カレンダーのアプリに入れる */
function AddToCalendar({ session }: { session: ScheduleSessionView }) {
  const scheduleUrl = new URL(routes.schedule(), env.webUrl).href;
  return (
    <details className="border-t border-mirai-panel pt-1 text-sm leading-relaxed text-black">
      {/* 狭い画面で字を大きくすると題と「閉じる」が並ばないので、下の段に送る */}
      <summary className={`${FOLD_SUMMARY_CLASS} flex-wrap`}>
        <span>
          <IconLabel icon={CalendarPlus}>カレンダーに入れる</IconLabel>
        </span>
        <FoldMark />
      </summary>
      <div className="mt-2 flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <h3 className="text-base font-bold">Googleカレンダー</h3>
          <p>
            <Phrased text="入れたい日を押すと、予定を足す画面が開きます。" />
          </p>
          <ul className="flex flex-wrap gap-2">
            {session.days
              .filter((d) => d.state !== "past")
              .map((d) => (
                <li key={d.date}>
                  <a
                    href={googleCalendarUrl(
                      d,
                      siteConfig.councilName,
                      scheduleUrl
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`flex min-h-11 items-center rounded-full px-4 font-bold ${PRESS_CLASS}`}
                  >
                    <span>
                      {d.dateLabel}
                      <NewTabNote />
                    </span>
                  </a>
                </li>
              ))}
          </ul>
        </div>
        <div className="flex flex-col gap-2">
          <h3 className="text-base font-bold">
            <Phrased text="ほかのカレンダー（iPhone・パソコンなど）" />
          </h3>
          {/* ファイルを受け取るだけで、ページは移らない（先読みもしない）ので <a>。
              target が無いと、読み込み中の線（NextTopLoader）が出たまま消えない */}
          <a
            href={plenaryCalendarPath(session.slug)}
            target="_self"
            className={`flex min-h-12 items-center rounded-xl px-4 py-2 font-bold ${PRESS_CLASS}`}
          >
            <span>
              <Phrased text="全部の日が入ったファイルを受け取る" />
            </span>
          </a>
        </div>
        <p>
          <Phrased text="あとで日程が変わっても、入れた予定は変わりません。変わったときは、前の予定を消してから入れ直してください。" />
        </p>
      </div>
    </details>
  );
}

function SessionSchedule({
  session,
  open,
}: {
  session: ScheduleSessionView;
  /** 終わった回を開いて出す（トップの「この回の日程」から来たとき） */
  open: boolean;
}) {
  const title = <SessionTitle name={session.name} status={session.status} />;
  const period = (
    <p className="text-sm text-mirai-text">
      {session.periodUnknown
        ? "会期の終わりは、まだ載っていません"
        : `会期：${formatSessionPeriod(session.start, session.end)}`}
    </p>
  );

  // 終わった回は畳む（今と次の回を先に見せる）
  if (session.status === "closed") {
    return (
      <details
        id={scheduleSessionAnchor(session.slug)}
        open={open}
        className="rounded-2xl border border-mirai-panel bg-white"
      >
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-5 [&::-webkit-details-marker]:hidden">
          {title}
          <FoldMark />
        </summary>
        <div className="flex flex-col gap-4 px-5 pb-5">
          {period}
          <DayList session={session} />
        </div>
      </details>
    );
  }

  return (
    <section
      id={scheduleSessionAnchor(session.slug)}
      className="flex flex-col gap-4 rounded-2xl border border-mirai-panel bg-white p-5"
    >
      <div className="flex flex-col gap-1">
        {title}
        {period}
      </div>
      <DayList session={session} />
      {hasComingDays(session) && <AddToCalendar session={session} />}
    </section>
  );
}

/**
 * 市のページから外れた、終わった回（日ごとの予定は無いので、会期だけを出す）。
 * トップから見に来たのに何も出ない、を避ける。
 */
async function EndedSessionFallback({ slug }: { slug: string }) {
  // 添えるだけの欄なので、DB が読めなくてもページ（市の予定）は出す。
  // 動的に描く印など Next が投げる知らせは握りつぶさず投げ直す
  const session = await getCouncilSessionBySlug(slug).catch((e) => {
    unstable_rethrow(e);
    console.error("Failed to load council session for schedule:", e);
    return null;
  });
  if (!session?.end_date) return null;
  if (
    sessionStatus(session.start_date, session.end_date, todayInJapan()) !==
    "closed"
  )
    return null;
  return (
    <section
      id={scheduleSessionAnchor(slug)}
      className="flex flex-col gap-3 rounded-2xl border border-mirai-panel bg-white p-5"
    >
      <div className="flex flex-col gap-1">
        <SessionTitle name={session.name} status="closed" />
        <p className="text-sm text-mirai-text">
          {`会期：${formatSessionPeriod(session.start_date, session.end_date)}`}
        </p>
      </div>
      <p className="text-sm text-mirai-text">
        <Phrased text="本会議の日ごとの予定は、市のサイトの予定のページから外れたため、ここには載せていません。" />
      </p>
    </section>
  );
}

/** いちばん近い本会議まで、あと何日か（数字を大きく見せる） */
function NextPlenaryNote({ next }: { next: NextPlenary }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-mirai-panel bg-white p-5 text-black big-text:flex-wrap">
      <CalendarDays
        className="size-10 shrink-0 text-primary-accent"
        aria-hidden
      />
      <p className="flex min-w-0 flex-col">
        <span className="text-sm">
          <Phrased text={`次の本会議は ${next.dateLabel}`} />
        </span>
        <span className="text-2xl font-bold">
          <KeyMark>
            {next.daysLeft === 0 ? "今日です" : `あと${next.daysLeft}日`}
          </KeyMark>
        </span>
      </p>
    </div>
  );
}

/** 市のページに載っている回の本会議の日程（市会のページから毎日取り込んだもの）。今の回・次の回を先に、終わった回は畳んで最後に */
export async function CouncilSchedule({
  focusSlug,
}: {
  /** トップの「この回の日程」から来たときの回（終わった回でも開いて出す） */
  focusSlug?: string;
}) {
  const today = todayInJapan();
  const sessions = buildScheduleView(await getUpcomingSessions(), today);
  const next = findNextPlenary(sessions, today);
  const fallbackSlug = slugToLookUp(focusSlug, sessions);

  return (
    <div className="flex flex-col gap-6">
      <FoldMemory />
      <div className="flex flex-col gap-3">
        <h1 className="text-2xl font-bold">定例会の日程</h1>
        <p className="leading-relaxed">
          <Phrased text="市のサイトに載っている定例会の、本会議の日付です。委員会の日程は載せていません。" />
        </p>
      </div>

      {next && <NextPlenaryNote next={next} />}

      {sessions.length === 0 ? (
        <p className="rounded-2xl border border-mirai-panel bg-white p-5 text-mirai-text">
          <Phrased text="次の定例会の日程は、このサイトにはまだ載っていません。最新の予定は、下の市のサイトのページで見られます。" />
        </p>
      ) : (
        sessions.map((s) => (
          <SessionSchedule
            key={s.slug}
            session={s}
            open={s.slug === focusSlug}
          />
        ))
      )}

      {fallbackSlug && <EndedSessionFallback slug={fallbackSlug} />}

      <WatchCouncil />

      <FoldCard
        id="schedule-words"
        icon={BookOpen}
        heading="ことばの説明"
        gist="本会議、質疑、付託など"
        size="lg"
      >
        <dl className="flex flex-col gap-2 text-sm leading-relaxed text-black">
          {GLOSSARY.map((g) => (
            <div key={g.term}>
              <dt className="font-bold">{g.term}</dt>
              <dd>
                <Phrased text={g.text} />
              </dd>
            </div>
          ))}
        </dl>
      </FoldCard>
    </div>
  );
}

/** ページの終わりの帯に置く、日程の断り書きと市のページへのリンク */
export function ScheduleNote() {
  return (
    <p className="text-sm text-mirai-text">
      <Phrased text="日程は変わることがあります。委員会の日程や最新の予定は、" />
      <a
        href={CITY_SCHEDULE_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="font-medium underline"
      >
        <Phrased text="横浜市会の「定例会・委員会の予定」のページ（市のサイト）" />
        <ExternalLink className="ml-0.5 inline h-3 w-3 align-baseline" />
        <NewTabNote />
      </a>
      で見られます。
    </p>
  );
}
