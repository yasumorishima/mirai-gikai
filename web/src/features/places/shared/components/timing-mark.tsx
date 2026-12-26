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

/** 文の前に置く、地図の印と同じ色と形 */
export function TimingMark({ timing }: { timing: Timing }) {
  return (
    <span
      aria-hidden
      className={`inline-block size-3.5 shrink-0 border-2 border-white forced-color-adjust-none ${TIMING_SHAPES[timing]}`}
    />
  );
}
