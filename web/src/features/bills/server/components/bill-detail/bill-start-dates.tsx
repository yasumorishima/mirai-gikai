import { CalendarDays, ChevronDown } from "lucide-react";
import { Phrased } from "@/lib/phrase/phrased";
import type { BillStatusEnum } from "../../../shared/types";
import type { BillStart } from "../../../shared/types/bill-start";
import {
  buildStartDatesView,
  splitShownStartLines,
} from "../../../shared/utils/bill-start-dates";

interface BillStartDatesProps {
  starts: BillStart[];
  status: BillStatusEnum;
}

function StartLines({ lines }: { lines: string[] }) {
  return (
    <ul className="mt-1 space-y-1">
      {lines.map((line) => (
        <li key={line}>
          <Phrased text={line} />
        </li>
      ))}
    </ul>
  );
}

/** 議案ページの頭に出す「いつから」（始まる日が分かる議案だけ） */
export function BillStartDates({ starts, status }: BillStartDatesProps) {
  const view = buildStartDatesView(starts, status);
  if (!view) return null;
  // 日が多いときは初めの日だけ出し、残りは畳む
  const { shown, folded } = splitShownStartLines(view.lines);

  return (
    <div className="flex gap-2 text-sm">
      <CalendarDays
        className="size-5 shrink-0 text-primary-accent"
        aria-hidden
      />
      <div>
        <p className="font-bold">いつから</p>
        {/* 採決前の一言は、読み上げでも日付より先に聞こえるよう前に置く */}
        {view.note && (
          <p className="mt-1 text-xs text-muted-foreground">{view.note}</p>
        )}
        <StartLines lines={shown} />
        {folded.length > 0 && (
          <details className="group mt-1">
            <summary className="flex cursor-pointer list-none items-center gap-1 py-1 font-bold text-primary-accent [&::-webkit-details-marker]:hidden">
              あと{folded.length}件の日を見る
              <ChevronDown
                className="h-4 w-4 transition-transform group-open:rotate-180"
                aria-hidden
              />
            </summary>
            <StartLines lines={folded} />
          </details>
        )}
      </div>
    </div>
  );
}
