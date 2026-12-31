import { CalendarDays } from "lucide-react";
import { FOLD_SUMMARY_CLASS, FoldMark } from "@/components/fold-mark";
import { KeyMark } from "@/components/key-mark";
import { UntilMidnight } from "@/components/until-midnight";
import { todayInJapan } from "@/features/council-sessions/shared/utils/session-period";
import { Phrased } from "@/lib/phrase/phrased";
import type { BillStatusEnum } from "../../../shared/types";
import type { BillStart } from "../../../shared/types/bill-start";
import {
  buildStartDatesView,
  type StartLine,
  splitShownStartLines,
} from "../../../shared/utils/bill-start-dates";

interface BillStartDatesProps {
  starts: BillStart[];
  status: BillStatusEnum;
}

/**
 * 始まる日の並び。何日もあるときは、点を線でつないで時間の順だと分かるようにする
 * （塗った点はもう始まったもの、枠だけの点はこれから）。
 */
function StartLines({
  lines,
  dotted,
  nearest,
}: {
  lines: readonly StartLine[];
  dotted: boolean;
  /** いちばん近い日の文。黄の印は、ここにだけ付ける */
  nearest?: string;
}) {
  return (
    <ol className="mt-1">
      {lines.map(({ text, started, countdown }) => (
        <li key={text} className="relative flex gap-2 pb-2 last:pb-0">
          {dotted && (
            <>
              <span
                aria-hidden="true"
                className="absolute top-3 -bottom-2 left-[5px] w-0.5 bg-mirai-border in-[li:last-child]:hidden"
              />
              <span
                aria-hidden="true"
                className={`relative mt-1 size-3 shrink-0 rounded-full border-2 border-primary-accent ${
                  started
                    ? "bg-primary-accent forced-colors:bg-[CanvasText]"
                    : "bg-white"
                }`}
              />
            </>
          )}
          <span>
            <Phrased text={text} />
            {countdown &&
              (text === nearest ? (
                <KeyMark className="ml-2 print:hidden">{countdown}</KeyMark>
              ) : (
                <span className="ml-1 inline-block font-bold text-primary-accent print:hidden">
                  （{countdown}）
                </span>
              ))}
            {dotted && started && (
              <span className="sr-only">（もう始まっています）</span>
            )}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** 議案ページの頭に出す「いつから」（始まる日が分かる議案だけ） */
export function BillStartDates({ starts, status }: BillStartDatesProps) {
  const view = buildStartDatesView(starts, status, todayInJapan());
  if (!view) return null;
  // 日が多いときは初めの日だけ出し、残りは畳む
  const { shown, folded } = splitShownStartLines(view.lines);
  const nearest = view.lines.find((line) => line.countdown)?.text;
  const dotted = view.lines.length > 1;
  const allStarted = dotted && view.lines.every((line) => line.started);
  const someStarted = dotted && view.lines.some((line) => line.started);

  return (
    <div className="flex gap-2 text-sm">
      <CalendarDays
        className="size-5 shrink-0 text-primary-accent"
        aria-hidden
      />
      <div>
        {/* 「今日から」も、次の日には消える */}
        {view.lines.some((line) => line.countdown) && <UntilMidnight />}
        <p className="font-bold">いつから</p>
        {/* 採決前の一言は、読み上げでも日付より先に聞こえるよう前に置く */}
        {view.note && (
          <p className="mt-1 text-xs text-muted-foreground">{view.note}</p>
        )}
        {allStarted && (
          <p className="mt-1 text-xs text-muted-foreground">
            どれも、もう始まっています
          </p>
        )}
        {someStarted && !allStarted && (
          <p aria-hidden="true" className="mt-1 text-xs text-muted-foreground">
            ●はもう始まったもの、○はこれから
          </p>
        )}
        <StartLines lines={shown} dotted={dotted} nearest={nearest} />
        {folded.length > 0 && (
          <details className="mt-1">
            <summary className={FOLD_SUMMARY_CLASS}>
              <span>あと{folded.length}件の日</span>
              <FoldMark />
            </summary>
            <StartLines lines={folded} dotted={dotted} nearest={nearest} />
          </details>
        )}
      </div>
    </div>
  );
}
