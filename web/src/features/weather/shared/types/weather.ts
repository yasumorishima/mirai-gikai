/** 天気の種類（絵を選ぶため） */
export type WeatherKind =
  | "sunny"
  | "partly-cloudy"
  | "cloudy"
  | "fog"
  | "drizzle"
  | "rain"
  | "snow"
  | "thunder";

export type DayWeather = {
  /** "2026-12-19" */
  date: string;
  label: string;
  kind: WeatherKind;
  max: number;
  min: number;
  /** 降水確率（%） */
  rain: number | null;
  /** 1 日の雨の量（mm） */
  rainMm: number | null;
};

export type HourWeather = {
  /** "06:00" */
  time: string;
  /** 明日の時刻か（夜に開くと、日付をまたいで先を出すため） */
  isTomorrow: boolean;
  label: string;
  kind: WeatherKind;
  temperature: number;
  /** 降水確率（%） */
  rain: number | null;
};

export type StationWeather = {
  /** いまの値の時刻（"19:30"） */
  observedAt: string;
  now: { label: string; kind: WeatherKind; temperature: number };
  /** きょうから最大 3 日（きょう・あす・あさって） */
  days: DayWeather[];
  /** いまから先の 3 時間ごと（6 つ・明日にまたがってよい） */
  hours: HourWeather[];
};
