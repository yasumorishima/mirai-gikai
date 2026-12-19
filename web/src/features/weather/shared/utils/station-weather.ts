import type { DayWeather, StationWeather, WeatherKind } from "../types/weather";

/** 横浜駅（西口と東口の間あたり）の位置 */
export const YOKOHAMA_STATION = { latitude: 35.4658, longitude: 139.6223 };

/**
 * 世界気象機関（WMO）の天気の番号を、短い日本語にする。
 * Open-Meteo はこの番号で天気を返す。知らない番号は null（帯ごと出さない）
 */
export function describeWeatherCode(
  code: number
): { label: string; kind: WeatherKind } | null {
  if (code === 0 || code === 1) return { label: "晴れ", kind: "sunny" };
  if (code === 2) return { label: "晴れ時々くもり", kind: "partly-cloudy" };
  if (code === 3) return { label: "くもり", kind: "cloudy" };
  if (code === 45 || code === 48) return { label: "霧", kind: "fog" };
  if (code >= 51 && code <= 57) return { label: "小雨", kind: "drizzle" };
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82))
    return { label: "雨", kind: "rain" };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86)
    return { label: "雪", kind: "snow" };
  if (code === 95 || code === 96 || code === 99)
    return { label: "雷雨", kind: "thunder" };
  return null;
}

const num = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) ? v : null;

function readDay(
  daily: Record<string, unknown>,
  index: number
): DayWeather | null {
  const at = (key: string) => {
    const list = daily[key];
    return Array.isArray(list) ? num(list[index]) : null;
  };
  const code = at("weather_code");
  const max = at("temperature_2m_max");
  const min = at("temperature_2m_min");
  if (code === null || max === null || min === null) return null;
  const described = describeWeatherCode(code);
  if (!described) return null;
  return {
    ...described,
    max: Math.round(max),
    min: Math.round(min),
    rain: at("precipitation_probability_max"),
  };
}

/**
 * Open-Meteo の答え（timezone=Asia/Tokyo）から、いま・きょう・あすを取り出す。
 * 形が違う・きょうの日付が無いときは null（帯を出さない）
 */
export function parseStationWeather(
  body: unknown,
  today: string
): StationWeather | null {
  if (!body || typeof body !== "object") return null;
  const { current, daily } = body as Record<string, unknown>;
  if (!current || typeof current !== "object") return null;
  if (!daily || typeof daily !== "object") return null;
  const cur = current as Record<string, unknown>;
  const day = daily as Record<string, unknown>;

  const temperature = num(cur.temperature_2m);
  const code = num(cur.weather_code);
  const time = typeof cur.time === "string" ? cur.time : "";
  // 前の日の値が残っていたら出さない（日付をまたいだ直後・取り直せないとき）
  if (!time.startsWith(`${today}T`)) return null;
  const observedAt = /T(\d{2}:\d{2})/.exec(time)?.[1];
  if (temperature === null || code === null || !observedAt) return null;
  const nowDescribed = describeWeatherCode(code);
  if (!nowDescribed) return null;

  const dates = Array.isArray(day.time) ? day.time : [];
  const index = dates.indexOf(today);
  if (index < 0) return null;
  const todayWeather = readDay(day, index);
  if (!todayWeather) return null;

  return {
    observedAt,
    now: { ...nowDescribed, temperature: Math.round(temperature) },
    today: todayWeather,
    tomorrow: readDay(day, index + 1),
  };
}

function daySentence(name: string, d: DayWeather): string {
  const rain = d.rain === null ? "" : `、降水確率${d.rain}パーセント`;
  return `${name}は${d.label}、最高${d.max}度、最低${d.min}度${rain}。`;
}

/** 画面読み上げ用に、帯の中身を 1 つの文にする（流れる帯は読み上げない） */
export function weatherSentence(w: StationWeather): string {
  return [
    `横浜駅のあたりの天気。${w.observedAt}の時点で、${w.now.label}、${w.now.temperature}度。`,
    daySentence("きょう", w.today),
    w.tomorrow ? daySentence("あす", w.tomorrow) : "",
  ].join("");
}
