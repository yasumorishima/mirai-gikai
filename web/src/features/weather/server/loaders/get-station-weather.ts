import "server-only";
import { todayInJapan } from "@/features/council-sessions/shared/utils/session-period";
import type { StationWeather } from "../../shared/types/weather";
import {
  addDays,
  parseStationWeather,
  YOKOHAMA_STATION,
} from "../../shared/utils/station-weather";

/** 天気は 30 分ごとに取り直す（それまでは前に取った値を使う） */
const REVALIDATE_SECONDS = 30 * 60;

/**
 * 横浜駅のあたりの天気を Open-Meteo（無料・鍵なし）から読む。
 * 読めない・遅いときは null（帯を出さないだけで、ページは止めない）。
 * 利用者のブラウザからは呼ばない（サーバーから読むので、利用者の情報は渡らない）
 */
export async function getStationWeather(): Promise<StationWeather | null> {
  const today = todayInJapan();
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.search = new URLSearchParams({
    latitude: String(YOKOHAMA_STATION.latitude),
    longitude: String(YOKOHAMA_STATION.longitude),
    current: "temperature_2m,weather_code,rain,showers,snowfall",
    daily:
      "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,rain_sum,showers_sum,snowfall_sum",
    hourly:
      "temperature_2m,weather_code,precipitation_probability,rain,showers,snowfall",
    timezone: "Asia/Tokyo",
    // 今日・明日・明後日。日付で頼む：取っておいた答え（30 分）は頼む中身ごとなので、
    // 日付が変わるとすぐ取り直す（forecast_days だと 0 時すぎに前の日の答えが残り、帯が消えていた）
    start_date: today,
    end_date: addDays(today, 2),
  }).toString();

  try {
    const res = await fetch(url, {
      next: { revalidate: REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return null;
    return parseStationWeather(await res.json(), today);
  } catch {
    return null;
  }
}
