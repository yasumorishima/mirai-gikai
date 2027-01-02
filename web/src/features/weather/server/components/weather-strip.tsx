import "server-only";
import { MapPin } from "lucide-react";
import { Container } from "@/components/layouts/container";
import { WeatherBand } from "../../client/components/weather-band";
import { WeatherDays } from "../../client/components/weather-days";
import { WeatherKindIcon as KindIcon } from "../../client/components/weather-kind-icon";
import type { DayWeather, StationWeather } from "../../shared/types/weather";
import { DAY_NAMES, weatherSentence } from "../../shared/utils/station-weather";
import { getStationWeather } from "../loaders/get-station-weather";

/** 流れる帯の 1 日分 */
function TickerDay({ name, day }: { name: string; day: DayWeather }) {
  return (
    <span className="inline-flex items-center gap-2">
      <KindIcon kind={day.kind} className="size-6 text-mirai-ticker-icon" />
      <span className="tabular-nums">
        <span className="font-bold">{name}</span> {day.label}{" "}
        <span className="font-bold">{day.max}℃</span>
        <span className="opacity-90"> / {day.min}℃</span>
        {day.rain !== null && (
          <span className="opacity-90"> 降水確率{day.rain}%</span>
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
      <span className="text-sm opacity-90">
        Open-Meteo の予報・{weather.observedAt}時点
      </span>
    </>
  );
}

/** 動きを減らす設定の人に出す、流さない 1 行 */
function Now({ weather }: { weather: StationWeather }) {
  return (
    <>
      <div className="text-xs leading-tight">横浜駅のあたり</div>
      <div className="flex items-center gap-1.5 leading-tight">
        <KindIcon
          kind={weather.now.kind}
          className="size-5 shrink-0 text-mirai-ticker-icon"
        />
        <span className="tabular-nums">
          <span className="font-bold">いま</span> {weather.now.label}{" "}
          <span className="font-bold">{weather.now.temperature}℃</span>
        </span>
      </div>
    </>
  );
}

function Detail({ weather }: { weather: StationWeather }) {
  return (
    <Container className="wide:max-w-none wide:px-0">
      <div className="flex flex-col gap-4 rounded-2xl border border-mirai-panel bg-white p-4">
        <div className="flex items-center gap-3 big-text:max-md:flex-wrap">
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

        <WeatherDays days={weather.days} />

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
 * トップのいちばん上に出す、横浜駅のあたりの天気の帯。
 * 画面の端から端まで（広い画面では本文の幅）の青の地に、いま・今日・明日を 1 行で横に流す。
 * 止めると、日ごとのカードと、押して選んだ日の 3 時間ごとを見やすく並べる。天気が読めないときは何も出さない
 */
export async function WeatherStrip() {
  const weather = await getStationWeather();
  if (!weather) return null;

  return (
    <WeatherBand
      sentence={weatherSentence(weather)}
      ticker={<Ticker weather={weather} />}
      now={<Now weather={weather} />}
      detail={<Detail weather={weather} />}
    />
  );
}

/** 読み込むまでの同じ高さの帯（読めた後に下のカードがずれないように） */
export function WeatherStripSkeleton() {
  return (
    <div
      className="min-h-12 big-text:max-md:min-h-[3.85rem] motion-reduce:big-text:max-md:min-h-[4.25rem] bg-mirai-ticker wide:rounded-xl print:hidden noscript:hidden"
      aria-hidden
    />
  );
}
