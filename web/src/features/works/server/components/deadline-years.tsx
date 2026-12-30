import { CalendarRange } from "lucide-react";
import { IconLabel } from "@/components/icon-label";
import { PRESS_CLASS } from "@/components/press-style";
import { TimingMark } from "@/features/places/shared/components/timing-mark";
import { TIMINGS } from "@/features/places/shared/utils/place-timing";
import { Phrased } from "@/lib/phrase/phrased";
import {
  type DeadlineYear,
  deadlineYears,
} from "../../shared/utils/works-view";

const HEADING_ID = "works-deadlines";

/** 期限の年の折りたたみの id（ます目から移る先） */
export const worksYearId = (year: number | null, past = false) =>
  `works-${past ? "past-" : ""}${year ?? "undated"}`;

/**
 * どの年に、いくつの工事の期限があるか。過ぎた年からこれからの年まで、印を数だけ並べる。
 * 押すと、その年の折りたたみが開く（FoldMemory）
 */
export function DeadlineYears({
  ongoing,
  past,
  longTermCount,
  thisYear,
}: {
  ongoing: readonly { until: string | null }[];
  past: readonly { until: string | null }[];
  /** ます目に入れていない、まとめてまかせる契約の数 */
  longTermCount: number;
  thisYear: number;
}) {
  const years = deadlineYears(ongoing, past);
  if (years.length < 2) return null;
  return (
    <section
      aria-labelledby={HEADING_ID}
      className="flex flex-col gap-3 rounded-2xl border border-mirai-panel bg-white p-4"
    >
      <h2 id={HEADING_ID} className="text-lg font-bold">
        <IconLabel icon={CalendarRange}>いつが期限か</IconLabel>
      </h2>
      <p className="text-sm">
        <Phrased
          text={`印1つが、契約1件です。年を押すと、下のその年が開きます。${
            longTermCount > 0
              ? `「まとめてまかせる契約」${longTermCount}件は、入れていません。`
              : ""
          }`}
        />
      </p>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {TIMINGS.filter(({ timing }) => timing !== "none").map(
          ({ timing, label }) => (
            <li key={timing} className="flex items-center gap-1.5">
              <TimingMark timing={timing} />
              <span>{label}</span>
            </li>
          )
        )}
      </ul>
      <div
        role="list"
        className="grid grid-cols-4 gap-2 sm:grid-cols-5 md:grid-cols-7 wide:grid-cols-5 large-font:max-[499px]:grid-cols-3 big-text:grid-cols-2"
      >
        {years.map((year) => (
          <YearCell
            key={year.year}
            {...year}
            isThisYear={year.year === thisYear}
          />
        ))}
      </div>
    </section>
  );
}

function YearCell({
  year,
  ahead,
  past,
  isThisYear,
}: DeadlineYear & { isThisYear: boolean }) {
  const count = ahead + past;
  const label = (
    <>
      <span className="text-sm font-bold">{`令和${year - 2018}年`}</span>
      <span className="text-xs">{isThisYear ? "ことし" : `${year}年`}</span>
    </>
  );
  // 期限の無い年は、間が空いていることを目で見せるためだけの枠（読み上げは飛ばす）
  if (count === 0) {
    return (
      <div
        aria-hidden="true"
        className="flex min-h-20 flex-col rounded-xl border border-dashed border-mirai-border px-2 py-1.5"
      >
        {label}
      </div>
    );
  }
  return (
    <div role="listitem" className="flex">
      <a
        href={`#${worksYearId(year, ahead === 0)}`}
        className={`flex min-h-20 w-full flex-col gap-1 rounded-xl px-2 py-1.5 ${PRESS_CLASS}`}
      >
        <span className="flex flex-col">{label}</span>
        <span className="text-sm">
          {`${count}件`}
          <span className="sr-only">
            {ahead === 0
              ? "、期限を過ぎた"
              : past === 0
                ? "、期限はこれから"
                : `、うち過ぎた${past}件`}
          </span>
        </span>
        <span aria-hidden="true" className="flex flex-wrap">
          {Array.from({ length: count }, (_, i) => (
            <TimingMark
              // biome-ignore lint/suspicious/noArrayIndexKey: 同じ形の印を数だけ並べる
              key={i}
              timing={i < past ? "past" : "ahead"}
            />
          ))}
        </span>
      </a>
    </div>
  );
}
