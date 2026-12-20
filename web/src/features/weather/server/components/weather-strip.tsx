import "server-only";
import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  type LucideIcon,
  MapPin,
  Sun,
} from "lucide-react";
import { Container } from "@/components/layouts/container";
import { WeatherBand } from "../../client/components/weather-band";
import type {
  DayWeather,
  StationWeather,
  WeatherKind,
} from "../../shared/types/weather";
import {
  DAY_NAMES,
  shortDayLabel,
  weatherSentence,
} from "../../shared/utils/station-weather";
import { getStationWeather } from "../loaders/get-station-weather";

const ICONS: Record<WeatherKind, LucideIcon> = {
  sunny: Sun,
  "partly-cloudy": CloudSun,
  cloudy: Cloud,
  fog: CloudFog,
  drizzle: CloudDrizzle,
  rain: CloudRain,
  snow: CloudSnow,
  thunder: CloudLightning,
};

function KindIcon({
  kind,
  className,
}: {
  kind: WeatherKind;
  className: string;
}) {
  const Icon = ICONS[kind];
  return <Icon className={`shrink-0 ${className}`} aria-hidden />;
}

/** 流れる帯の 1 日分 */
function TickerDay({ name, day }: { name: string; day: DayWeather }) {
  return (
    <span className="inline-flex items-center gap-2">
      <KindIcon kind={day.kind} className="size-6 text-mirai-ticker-icon" />
      <span className="tabular-nums">
        <span className="font-bold">{name}</span> {day.label}{" "}
        <span className="font-bold">{day.max}℃</span>
        <span className="opacity-80"> / {day.min}℃</span>
        {day.rain !== null && (
          <span className="opacity-80"> 降水確率{day.rain}%</span>
        )}
      </span>
    </span>
  );
}

function Ticker({ weather }: { weather: StationWeather }) {
  return (
    <>
      <span className="inline-flex items-center gap-1.5 font-bold">
        <MapPin className="size-5 shrink-0" aria-hidden />
        <span>横浜駅のあたり</span>
      </span>
      <span className="inline-flex items-center gap-2">
        <KindIcon
          kind={weather.now.kind}
          className="size-6 text-mirai-ticker-icon"
        />
        <span className="tabular-nums">
          <span className="font-bold">いま</span> {weather.now.label}{" "}
          <span className="font-bold">{weather.now.temperature}℃</span>
        </span>
      </span>
      {weather.days.map((d, i) => (
        <TickerDay key={d.date} name={DAY_NAMES[i]} day={d} />
      ))}
      <span className="text-sm opacity-80">
        Open-Meteo の予報・{weather.observedAt}時点
      </span>
    </>
  );
}

/** 止めたときに出す、日ごとのカード（ファニーズ・南高の天気のページと同じ並び） */
function DayCard({ index, day }: { index: number; day: DayWeather }) {
  const isToday = index === 0;
  return (
    <div
      className={`flex min-w-0 flex-col items-center gap-1 rounded-xl border-2 p-2 text-center sm:p-4 ${
        isToday
          ? "border-primary bg-primary/10"
          : "border-transparent bg-mirai-surface-muted"
      }`}
    >
      <p
        className={`text-base font-bold sm:text-lg ${isToday ? "text-primary-accent" : ""}`}
      >
        {DAY_NAMES[index]}
      </p>
      <p className="text-sm text-mirai-text-muted">{shortDayLabel(day.date)}</p>
      <KindIcon
        kind={day.kind}
        className="my-1 size-10 text-primary-accent sm:size-12"
      />
      {/* 「晴れ時々くもり」は狭いカードで 2 行になるので、どのカードも 2 行分の高さにして、下の気温の段をそろえる */}
      <p className="flex min-h-[2lh] items-center text-sm leading-tight">
        <span>{day.label}</span>
      </p>
      {/* 2 けたの気温（10° / 2°）がごく狭い画面で 2 行にならないよう、1 行にしてそこだけ字を少し小さく */}
      <p className="whitespace-nowrap text-lg font-bold tabular-nums max-[359px]:text-base sm:text-2xl">
        <span className="sr-only">最高</span>
        {day.max}°<span aria-hidden> / </span>
        <span className="sr-only">、最低</span>
        {day.min}°
      </p>
      {day.rain !== null && (
        <div className="mt-1 w-full">
          <div className="h-2 overflow-hidden rounded-full bg-mirai-progress-track">
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${day.rain}%` }}
            />
          </div>
          {/* 狭いスマホでは「降水 100%」だけ 2 行になるので、2 行分の高さにして下の雨量の段をそろえる */}
          <p className="mt-1 flex items-center justify-center text-base font-bold leading-tight tabular-nums max-sm:min-h-[2lh]">
            <span>降水 {day.rain}%</span>
          </p>
        </div>
      )}
      {day.rainMm !== null && (
        <p className="text-sm text-mirai-text-muted tabular-nums">
          雨量 <span className="font-bold text-mirai-text">{day.rainMm}</span>
          mm
        </p>
      )}
    </div>
  );
}

function Detail({ weather }: { weather: StationWeather }) {
  const hasTomorrow = weather.hours.some((h) => h.isTomorrow);
  return (
    <Container>
      <div className="flex flex-col gap-4 rounded-2xl bg-white p-4">
        <div className="flex items-center gap-3">
          <KindIcon
            kind={weather.now.kind}
            className="size-12 text-primary-accent"
          />
          <div className="flex flex-col">
            <p className="text-lg font-bold">いまの天気</p>
            <p className="text-sm text-mirai-text-muted">
              {weather.now.label}・{weather.observedAt}時点
            </p>
          </div>
          <p className="ml-auto text-4xl font-bold tabular-nums">
            {weather.now.temperature}
            <span className="text-xl">℃</span>
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {weather.days.map((d, i) => (
            <DayCard key={d.date} index={i} day={d} />
          ))}
        </div>

        {weather.hours.length > 0 && (
          <div>
            <h3 className="mb-2 text-base font-bold">これからの3時間ごと</h3>
            <div className="flex gap-3 overflow-x-auto pb-1 sm:justify-around">
              {weather.hours.map((h) => (
                <div
                  key={h.time}
                  className="flex min-w-13 shrink-0 flex-col items-center gap-1"
                >
                  {/* 夜に開くと明日の分まで出すので、日付が変わったら分かるように「明日」を時刻の上の行に出す（横に並べると列の幅を超えて隣と重なる）。
                      表示する時間帯に明日の列が 1 つでもあるときは、全部の列に同じ高さの行を取って段をそろえる */}
                  <span className="flex flex-col items-center whitespace-nowrap text-sm leading-tight text-mirai-text-muted tabular-nums">
                    {hasTomorrow && (
                      <span className="min-h-[1lh] font-bold">
                        {h.isTomorrow ? "明日" : ""}
                        {/* 読み上げで「明日」と時刻がつながって読めるように */}
                        {h.isTomorrow && <span className="sr-only"> </span>}
                      </span>
                    )}
                    {h.time}
                  </span>
                  <KindIcon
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
          </div>
        )}

        <p className="text-right text-xs text-mirai-text-muted">
          天気のデータ：
          <a
            href="https://open-meteo.com/"
            className="underline underline-offset-2"
          >
            Open-Meteo
          </a>
          （30分ごとに取り直します）
        </p>
      </div>
    </Container>
  );
}

/**
 * トップの上に出す、横浜駅のあたりの天気の帯（南高 OB 会・ファニーズのサイトの天気の帯と同じ作り）。
 * 画面の端から端までの濃い紺の地に、いま・今日・明日を 1 行で横に流す。
 * 止めると、日ごとのカードとこれからの時間ごとを見やすく並べる。天気が読めないときは何も出さない
 */
export async function WeatherStrip() {
  const weather = await getStationWeather();
  if (!weather) return null;

  return (
    <WeatherBand
      sentence={weatherSentence(weather)}
      ticker={<Ticker weather={weather} />}
      detail={<Detail weather={weather} />}
    />
  );
}

/** 読み込むまでの同じ高さの帯（読めた後に下のカードがずれないように） */
export function WeatherStripSkeleton() {
  return (
    <div
      className="mb-4 min-h-12 border-t-2 border-mirai-ticker-line bg-mirai-ticker print:hidden"
      aria-hidden
    />
  );
}
