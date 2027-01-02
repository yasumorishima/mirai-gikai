"use client";

import { PRESS_SELECTED_CLASS } from "@/components/press-style";
import { Button } from "@/components/ui/button";
import { TimingMark } from "../../shared/components/timing-mark";
import { TIMINGS, type Timing } from "../../shared/utils/place-timing";

/** 印の色の説明。押すと、地図をその色の場所だけにしぼる。もう一度押すと戻す */
export function TimingFilter({
  places,
  only,
  onPick,
}: {
  places: readonly { timing: Timing }[];
  only: Timing | undefined;
  onPick: (timing: Timing) => void;
}) {
  const countOf = (timing: Timing) =>
    places.filter((p) => p.timing === timing).length;
  return (
    <div className="noscript:hidden flex flex-col gap-2 rounded-2xl border border-mirai-panel bg-white p-3">
      <div className="text-base font-bold">色の意味（押すと、しぼれます）</div>
      <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
        {TIMINGS.filter(({ timing }) => countOf(timing) > 0).map(
          ({ timing, label }) => (
            <Button
              key={timing}
              variant="outline"
              aria-pressed={only === timing}
              onClick={() => onPick(timing)}
              className={`h-auto min-h-11 justify-start whitespace-normal px-3 py-1.5 text-left big-text:flex-wrap big-text:rounded-2xl ${only === timing ? PRESS_SELECTED_CLASS : ""}`}
            >
              <TimingMark timing={timing} />
              <span className="min-w-0 flex-1 big-text:basis-[5rem]">
                {label}
              </span>
              <span className="ml-auto shrink-0">{`${countOf(timing)}か所`}</span>
            </Button>
          )
        )}
      </div>
      <div className="text-sm">
        工事などの契約の、市会の議案や報告に書かれた期限で分けています。工事が終わったかどうかは分かりません。
      </div>
    </div>
  );
}
