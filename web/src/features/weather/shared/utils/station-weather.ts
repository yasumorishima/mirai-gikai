import type {
  DayWeather,
  HourWeather,
  StationWeather,
  WeatherKind,
} from "../types/weather";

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
  const dates = Array.isArray(daily.time) ? daily.time : [];
  const date = dates[index];
  const code = at("weather_code");
  const max = at("temperature_2m_max");
  const min = at("temperature_2m_min");
  if (typeof date !== "string") return null;
  if (code === null || max === null || min === null) return null;
  const described = describeWeatherCode(code);
  if (!described) return null;
  const rainMm = at("precipitation_sum");
  return {
    date,
    ...described,
    max: Math.round(max),
    min: Math.round(min),
    rain: at("precipitation_probability_max"),
    rainMm: rainMm === null ? null : Math.round(rainMm * 10) / 10,
  };
}

/** 時間ごとに出す数 */
const HOUR_SLOTS = 6;

/**
 * いまの時刻から先の 3 時間ごと（0・3・6…21 時）を 6 つ取り出す（明日にまたがってよい）。
 * いまの時刻を含む枠から始める（19:30 なら 18:00 から）。読めない時刻は飛ばす
 */
function readHours(
  hourly: Record<string, unknown>,
  today: string,
  nowTime: string
): HourWeather[] {
  const times = Array.isArray(hourly.time) ? hourly.time : [];
  const list = (key: string) =>
    Array.isArray(hourly[key]) ? (hourly[key] as unknown[]) : [];
  const temps = list("temperature_2m");
  const codes = list("weather_code");
  const rains = list("precipitation_probability");
  const slotHour = Math.floor(Number(nowTime.slice(11, 13)) / 3) * 3;
  const from = `${today}T${String(slotHour).padStart(2, "0")}:00`;
  const hours: HourWeather[] = [];
  for (let i = 0; i < times.length && hours.length < HOUR_SLOTS; i++) {
    const t = times[i];
    if (typeof t !== "string" || t < from) continue;
    if (Number(t.slice(11, 13)) % 3 !== 0) continue;
    const temperature = num(temps[i]);
    const code = num(codes[i]);
    if (temperature === null || code === null) continue;
    const described = describeWeatherCode(code);
    if (!described) continue;
    hours.push({
      time: t.slice(11, 16),
      isTomorrow: !t.startsWith(`${today}T`),
      ...described,
      temperature: Math.round(temperature),
      rain: num(rains[i]),
    });
  }
  return hours;
}

/**
 * Open-Meteo の答え（timezone=Asia/Tokyo）から、いま・3 日分・これからの時間ごとを取り出す。
 * 形が違う・きょうの日付が無い・いまの値が前の日のものなら null（帯を出さない）
 */
export function parseStationWeather(
  body: unknown,
  today: string
): StationWeather | null {
  if (!body || typeof body !== "object") return null;
  const { current, daily, hourly } = body as Record<string, unknown>;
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
  const days: DayWeather[] = [];
  for (let i = index; i < index + 3; i++) {
    const d = readDay(day, i);
    if (!d) break;
    days.push(d);
  }
  if (days.length === 0) return null;

  return {
    observedAt,
    now: { ...nowDescribed, temperature: Math.round(temperature) },
    days,
    hours:
      hourly && typeof hourly === "object"
        ? readHours(hourly as Record<string, unknown>, today, time)
        : [],
  };
}

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

/** "2026-12-19" → "土 12/19" */
export function shortDayLabel(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${weekday} ${m}/${d}`;
}

/** 3 日分の呼び名（きょう・あす・あさって） */
export const DAY_NAMES = ["今日", "明日", "明後日"] as const;

function daySentence(name: string, d: DayWeather): string {
  const rain = d.rain === null ? "" : `、降水確率${d.rain}パーセント`;
  return `${name}は${d.label}、最高${d.max}度、最低${d.min}度${rain}。`;
}

/** 画面読み上げ用に、帯の中身を 1 つの文にする（流れる帯は読み上げない） */
export function weatherSentence(w: StationWeather): string {
  return [
    `横浜駅のあたりの天気。${w.observedAt}の時点で、${w.now.label}、${w.now.temperature}度。`,
    ...w.days.map((d, i) => daySentence(DAY_NAMES[i], d)),
  ].join("");
}
