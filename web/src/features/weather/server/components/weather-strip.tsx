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
import { WeatherMarquee } from "../../client/components/weather-marquee";
import type { DayWeather, WeatherKind } from "../../shared/types/weather";
import { weatherSentence } from "../../shared/utils/station-weather";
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

function KindIcon({ kind }: { kind: WeatherKind }) {
  const Icon = ICONS[kind];
  return (
    <Icon
      className="size-6 shrink-0 text-mirai-ticker-icon md:size-7"
      aria-hidden
    />
  );
}

function Day({ name, day }: { name: string; day: DayWeather }) {
  return (
    <span className="inline-flex items-center gap-2">
      <KindIcon kind={day.kind} />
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

const BAND =
  "mb-4 flex min-h-12 items-center border-t-2 border-mirai-ticker-line bg-mirai-ticker pr-2 pl-4 text-mirai-on-ticker sm:pl-6 print:hidden";

/**
 * トップの上に出す、横浜駅のあたりの天気の帯（南高 OB 会のサイトの天気の帯と同じ作り）。
 * 画面の端から端までの濃い紺の地に、いま・きょう・あすを 1 行で横に流す。
 * 天気が読めないときは何も出さない
 */
export async function WeatherStrip() {
  const weather = await getStationWeather();
  if (!weather) return null;

  return (
    <div className={BAND}>
      {/* 画面読み上げには、流れる帯の代わりにこの文を 1 回だけ読ませる */}
      <p className="sr-only">{weatherSentence(weather)}</p>
      <WeatherMarquee>
        <span className="inline-flex items-center gap-1.5 font-bold">
          <MapPin className="size-5 shrink-0" aria-hidden />
          横浜駅のあたり
        </span>
        <span className="inline-flex items-center gap-2">
          <KindIcon kind={weather.now.kind} />
          <span className="tabular-nums">
            <span className="font-bold">いま</span> {weather.now.label}{" "}
            <span className="font-bold">{weather.now.temperature}℃</span>
          </span>
        </span>
        <Day name="きょう" day={weather.today} />
        {weather.tomorrow && <Day name="あす" day={weather.tomorrow} />}
        <span className="text-sm opacity-80">
          Open-Meteo の予報・{weather.observedAt}時点
        </span>
      </WeatherMarquee>
    </div>
  );
}

/** 読み込むまでの同じ高さの帯（読めた後に下のカードがずれないように） */
export function WeatherStripSkeleton() {
  return <div className={BAND} aria-hidden />;
}
