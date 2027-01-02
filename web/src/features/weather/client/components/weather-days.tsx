"use client";

import { useId, useState } from "react";
import { SELECTED_FILL_CLASS } from "@/components/press-style";
import { Button } from "@/components/ui/button";
import type { DayWeather } from "../../shared/types/weather";
import { DAY_NAMES, shortDayLabel } from "../../shared/utils/station-weather";
import { WeatherKindIcon } from "./weather-kind-icon";

/** 日のカード 1 枚。押すとその日の 3 時間ごとを下に出す */
function DayCard({
  index,
  day,
  selected,
  hoursId,
  onSelect,
}: {
  index: number;
  day: DayWeather;
  selected: boolean;
  hoursId: string;
  onSelect: () => void;
}) {
  return (
    <Button
      variant="outline"
      onClick={onSelect}
      aria-pressed={selected}
      aria-controls={hoursId}
      // Button の既定（丸い・1 行・高さ固定）を、カードの形に置き換える
      className={`h-auto min-w-0 flex-col justify-start gap-1 whitespace-normal rounded-xl p-2 font-normal text-mirai-text sm:p-4 ${
        selected
          ? "border-primary-accent bg-white ring-2 ring-primary-accent ring-inset hover:bg-white"
          : ""
      }`}
    >
      <span
        className={`w-full rounded-md py-0.5 text-base font-bold sm:text-lg ${selected ? SELECTED_FILL_CLASS : ""}`}
      >
        {DAY_NAMES[index]}
      </span>
      <span className="text-sm text-mirai-text-muted">
        {shortDayLabel(day.date)}
      </span>
      {/* 絵を span に入れる（Button の「絵がじかの子なら横の余白を変える」指定がカードに効かないように） */}
      <span className="my-1">
        <WeatherKindIcon
          kind={day.kind}
          className="size-10 text-primary-accent sm:size-12"
        />
      </span>
      {/* 「晴れ時々くもり」は狭いカードで 2 行になるので、どのカードも 2 行分の高さにして、下の気温の段をそろえる */}
      <span className="flex min-h-[2lh] items-center text-sm leading-tight">
        <span>{day.label}</span>
      </span>
      {/* 2 けたの気温（10° / 2°）がごく狭い画面で 2 行にならないよう、1 行にしてそこだけ字を少し小さく */}
      <span className="whitespace-nowrap text-lg font-bold tabular-nums max-[359px]:text-base sm:text-2xl">
        <span className="sr-only">最高</span>
        {day.max}°<span aria-hidden> / </span>
        <span className="sr-only">、最低</span>
        {day.min}°
      </span>
      {day.rain !== null && (
        <span className="mt-1 block w-full">
          <span className="block h-2 overflow-hidden rounded-full bg-mirai-progress-track forced-colors:border forced-colors:border-[CanvasText]">
            <span
              className="block h-full rounded-full bg-mirai-mark forced-colors:bg-[CanvasText]"
              style={{ width: `${day.rain}%` }}
            />
          </span>
          {/* 狭いスマホでは「降水 100%」だけ 2 行になるので、2 行分の高さにして下の雨量の段をそろえる */}
          <span className="mt-1 flex items-center justify-center text-base font-bold leading-tight tabular-nums max-sm:min-h-[2lh]">
            <span>降水 {day.rain}%</span>
          </span>
        </span>
      )}
      {day.rainMm !== null && (
        <span className="text-sm text-mirai-text-muted tabular-nums">
          雨量 <span className="font-bold text-mirai-text">{day.rainMm}</span>
          mm
        </span>
      )}
    </Button>
  );
}

/**
 * 今日・明日・明後日のカードと、選んだ日の 3 時間ごと。
 * はじめは今日を選んでおく。押すと下の 3 時間ごとがその日に変わる
 */
export function WeatherDays({ days }: { days: DayWeather[] }) {
  const [selected, setSelected] = useState(0);
  const hoursId = useId();
  const day = days[selected] ?? days[0];

  return (
    <>
      <div className="grid grid-cols-3 gap-2 big-text:max-md:grid-cols-1">
        {days.map((d, i) => (
          <DayCard
            key={d.date}
            index={i}
            day={d}
            selected={i === selected}
            hoursId={hoursId}
            onSelect={() => setSelected(i)}
          />
        ))}
      </div>
      <p className="-mt-2 text-sm text-mirai-text-muted">
        日を押すと、その日の3時間ごとに変わります
      </p>

      {/* 押して変わったことを画面読み上げに伝える（見出しはふりがなが入るので、読み上げ用の文を別に置く。
          div なのは、ふりがなの対象から外すため） */}
      <div className="sr-only" aria-live="polite">
        {`${DAY_NAMES[days.indexOf(day)]}の3時間ごとを表示しています`}
      </div>
      {/* 日を変えたら作り直す（ふりがなで文字を置き換えた所を React が書き換えて、古い日のまま残らないように） */}
      <div id={hoursId} key={day.date}>
        <h3 className="mb-2 text-base font-bold">
          {DAY_NAMES[days.indexOf(day)]}（{shortDayLabel(day.date)}）の3時間ごと
        </h3>
        {day.hours.length > 0 ? (
          <div className="grid grid-cols-4 big-text:max-md:grid-cols-3 gap-x-1 gap-y-3 pb-1 sm:flex sm:justify-around">
            {day.hours.map((h) => (
              <div
                key={h.time}
                className="relative flex min-w-13 flex-col items-center gap-1"
              >
                <span className="text-sm text-mirai-text-muted tabular-nums">
                  {h.time}
                </span>
                <WeatherKindIcon
                  kind={h.kind}
                  className="size-8 text-primary-accent"
                />
                <span className="sr-only">{h.label}</span>
                <span className="text-lg font-bold tabular-nums">
                  {h.temperature}°
                </span>
                {h.rain !== null && (
                  <span className="text-sm tabular-nums">
                    <span className="sr-only">降水確率</span>
                    {h.rain}%
                  </span>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-mirai-text-muted">
            この日の3時間ごとの予報はありません
          </p>
        )}
      </div>
    </>
  );
}
