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
  label: string;
  kind: WeatherKind;
  max: number;
  min: number;
  /** 降水確率（%） */
  rain: number | null;
};

export type StationWeather = {
  /** いまの値の時刻（"19:30"） */
  observedAt: string;
  now: { label: string; kind: WeatherKind; temperature: number };
  today: DayWeather;
  tomorrow: DayWeather | null;
};
