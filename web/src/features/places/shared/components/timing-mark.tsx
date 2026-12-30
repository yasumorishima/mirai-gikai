import type { Timing } from "../utils/place-timing";

/** 色が見分けにくくても分かるように、形も変える（ひし形・丸・四角） */
export const TIMING_SHAPES: Record<Timing, string> = {
  ahead: "bg-mirai-pin-ahead rotate-45 scale-90 rounded-[2px]",
  past: "bg-mirai-pin-past rounded-full",
  none: "bg-mirai-pin-none rounded-[2px]",
};

/** 印の色の、札の地 */
export const TIMING_LABELS: Record<Timing, string> = {
  ahead: "bg-mirai-pin-ahead",
  past: "bg-mirai-pin-past",
  none: "bg-mirai-pin-none",
};

/** 暗い画面の地では、明るい色のほうにして沈まないようにする */
const DARK_MARKS: Record<Timing, string> = {
  ahead: "dark:bg-mirai-place-ahead",
  past: "dark:bg-mirai-place-past",
  none: "dark:bg-mirai-place-none",
};

/** 文の前に置く、地図の印と同じ色と形 */
export function TimingMark({ timing }: { timing: Timing }) {
  return (
    <span
      aria-hidden
      className={`inline-block size-3.5 shrink-0 border-2 border-white [print-color-adjust:exact] forced-color-adjust-none ${TIMING_SHAPES[timing]} ${DARK_MARKS[timing]}`}
    />
  );
}
