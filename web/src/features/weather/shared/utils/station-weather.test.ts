import { describe, expect, it } from "vitest";
import {
  addDays,
  describeWeatherCode,
  parseStationWeather,
  shortDayLabel,
  toSleetCode,
  weatherSentence,
} from "./station-weather";

const body = {
  current: { time: "2026-12-19T19:30", temperature_2m: 10.1, weather_code: 1 },
  daily: {
    time: ["2026-12-19", "2026-12-20", "2026-12-21", "2026-12-22"],
    weather_code: [2, 63, 3, 0],
    temperature_2m_max: [12.4, 7.9, 5.2, 9],
    temperature_2m_min: [7.9, 1.4, 2.1, 0],
    precipitation_probability_max: [4, 100, 76, 0],
    precipitation_sum: [0, 23.84, 2.7, 0],
  },
  hourly: {
    time: [
      "2026-12-19T15:00",
      "2026-12-19T18:00",
      "2026-12-19T19:00",
      "2026-12-19T21:00",
      "2026-12-20T00:00",
      "2026-12-20T03:00",
      "2026-12-20T06:00",
      "2026-12-20T09:00",
      "2026-12-20T12:00",
    ],
    temperature_2m: [12, 11.4, 11, 9, 7, 5, 3, 4, 6],
    weather_code: [2, 1, 1, 3, 3, 61, 63, 63, 63],
    precipitation_probability: [0, 0, 0, 10, 40, 80, 90, 100, 100],
  },
};

describe("describeWeatherCode", () => {
  it("番号を短い日本語にする", () => {
    expect(describeWeatherCode(0)?.label).toBe("晴れ");
    expect(describeWeatherCode(2)?.label).toBe("晴れ時々くもり");
    expect(describeWeatherCode(3)?.label).toBe("くもり");
    expect(describeWeatherCode(53)?.label).toBe("小雨");
    expect(describeWeatherCode(81)?.label).toBe("雨");
    expect(describeWeatherCode(73)?.label).toBe("雪");
    expect(describeWeatherCode(68)).toEqual({ label: "みぞれ", kind: "sleet" });
    expect(describeWeatherCode(66)).toEqual({ label: "凍る雨", kind: "sleet" });
    expect(describeWeatherCode(56)?.kind).toBe("sleet");
    expect(describeWeatherCode(55)?.kind).toBe("drizzle");
    expect(describeWeatherCode(65)?.kind).toBe("rain");
    expect(describeWeatherCode(95)?.label).toBe("雷雨");
  });

  it("知らない番号は null", () => {
    expect(describeWeatherCode(4)).toBeNull();
    expect(describeWeatherCode(100)).toBeNull();
  });
});

describe("parseStationWeather", () => {
  it("いま・今日から 3 日・日ごとの 6〜21 時の 3 時間ごとを取り出し、丸める", () => {
    const w = parseStationWeather(body, "2026-12-19");
    expect(w?.observedAt).toBe("19:30");
    expect(w?.now).toEqual({ label: "晴れ", kind: "sunny", temperature: 10 });
    expect(w?.days).toHaveLength(3);
    expect(w?.days[0]).toEqual({
      date: "2026-12-19",
      label: "晴れ時々くもり",
      kind: "partly-cloudy",
      max: 12,
      min: 8,
      rain: 4,
      rainMm: 0,
      // 3 時間ごとでない 19:00 は飛ばす
      hours: [
        {
          time: "15:00",
          label: "晴れ時々くもり",
          kind: "partly-cloudy",
          temperature: 12,
          rain: 0,
        },
        {
          time: "18:00",
          label: "晴れ",
          kind: "sunny",
          temperature: 11,
          rain: 0,
        },
        {
          time: "21:00",
          label: "くもり",
          kind: "cloudy",
          temperature: 9,
          rain: 10,
        },
      ],
    });
    expect(w?.days[1].rainMm).toBe(23.8);
    // 6 時より前（0・3 時）は出さない
    expect(w?.days[1].hours.map((h) => h.time)).toEqual([
      "06:00",
      "09:00",
      "12:00",
    ]);
    expect(w?.days[2].hours).toEqual([]);
  });

  it("きょうの日付から数える（足りなければある分だけ）", () => {
    const w = parseStationWeather(
      { ...body, current: { ...body.current, time: "2026-12-21T00:15" } },
      "2026-12-21"
    );
    expect(w?.days.map((d) => d.date)).toEqual(["2026-12-21", "2026-12-22"]);
  });

  it("いまの値が前の日のものなら null（日付をまたいだ古い答えを出さない）", () => {
    expect(parseStationWeather(body, "2026-12-20")).toBeNull();
  });

  it("きょうの日付が無い・形が違うときは null", () => {
    expect(parseStationWeather(null, "2026-12-19")).toBeNull();
    expect(parseStationWeather({ current: {} }, "2026-12-19")).toBeNull();
    expect(
      parseStationWeather(
        { ...body, daily: { ...body.daily, time: ["2026-12-18"] } },
        "2026-12-19"
      )
    ).toBeNull();
    expect(
      parseStationWeather(
        { ...body, current: { ...body.current, temperature_2m: null } },
        "2026-12-19"
      )
    ).toBeNull();
  });

  it("時間ごとが無くても、帯は出す（日ごとの 3 時間ごとは空）", () => {
    const { hourly: _, ...noHourly } = body;
    const w = parseStationWeather(noHourly, "2026-12-19");
    expect(w?.days.map((d) => d.hours)).toEqual([[], [], []]);
  });
});

describe("toSleetCode", () => {
  it("雨と雪が両方 0 より多ければ、みぞれ（68）にする", () => {
    expect(toSleetCode(71, 0.1, 0, 0.07)).toBe(68);
    expect(toSleetCode(61, 0, 0.4, 0.2)).toBe(68);
  });

  it("片方だけ・値が無い・雨と雪でない番号なら、そのまま", () => {
    expect(toSleetCode(71, 0, 0, 0.5)).toBe(71);
    expect(toSleetCode(63, 2, 0, 0)).toBe(63);
    expect(toSleetCode(63, null, undefined, "x")).toBe(63);
    expect(toSleetCode(95, 1, 0, 0.5)).toBe(95);
    expect(toSleetCode(3, 1, 0, 0.5)).toBe(3);
  });

  it("答えの雨と雪から、いま・日ごと・3 時間ごとを、みぞれにする", () => {
    const w = parseStationWeather(
      {
        ...body,
        current: {
          ...body.current,
          weather_code: 71,
          rain: 0.1,
          snowfall: 0.1,
        },
        daily: {
          ...body.daily,
          rain_sum: [0, 5, 0, 0],
          showers_sum: [0, 0, 0, 0],
          snowfall_sum: [0, 1.2, 0, 0],
        },
        hourly: {
          ...body.hourly,
          rain: [0, 0, 0, 0, 0, 0, 0.3, 0, 0],
          showers: [0, 0, 0, 0, 0, 0, 0, 0, 0],
          snowfall: [0, 0, 0, 0, 0, 0, 0.1, 0, 0],
        },
      },
      "2026-12-19"
    );
    if (!w) throw new Error("parse failed");
    expect(w.now).toMatchObject({ label: "みぞれ", kind: "sleet" });
    expect(w.days[1]).toMatchObject({ label: "みぞれ", kind: "sleet" });
    expect(w.days[1].hours[0]).toMatchObject({ time: "06:00", kind: "sleet" });
    expect(w.days[1].hours[1]).toMatchObject({ time: "09:00", kind: "rain" });
    expect(weatherSentence(w)).toContain("明日はみぞれ、");
  });

  it("朝に雨・夜に雪（同じ時間に混じらない）日は、みぞれにしない", () => {
    const w = parseStationWeather(
      {
        ...body,
        daily: {
          ...body.daily,
          rain_sum: [0, 5, 0, 0],
          showers_sum: [0, 0, 0, 0],
          snowfall_sum: [0, 1.2, 0, 0],
        },
        hourly: {
          ...body.hourly,
          rain: [0, 0, 0, 0, 0, 0, 0.3, 0, 0],
          showers: [0, 0, 0, 0, 0, 0, 0, 0, 0],
          snowfall: [0, 0, 0, 0, 0, 0, 0, 0, 0.4],
        },
      },
      "2026-12-19"
    );
    if (!w) throw new Error("parse failed");
    expect(w.days[1]).toMatchObject({ label: "雨", kind: "rain" });
  });
});

describe("addDays", () => {
  it("日を足す（月・年をまたいでも）", () => {
    expect(addDays("2026-12-20", 2)).toBe("2026-12-22");
    expect(addDays("2026-12-31", 2)).toBe("2027-01-02");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
  });
});

describe("shortDayLabel", () => {
  it("曜日と月日にする", () => {
    expect(shortDayLabel("2026-12-19")).toBe("土 12/19");
    expect(shortDayLabel("2027-01-04")).toBe("月 1/4");
  });
});

describe("weatherSentence", () => {
  it("読み上げ用の文にする", () => {
    const w = parseStationWeather(body, "2026-12-19");
    if (!w) throw new Error("parse failed");
    expect(weatherSentence(w)).toBe(
      "横浜駅のあたりの天気。19:30の時点で、晴れ、10度。今日は晴れ時々くもり、最高12度、最低8度、降水確率4パーセント。明日は雨、最高8度、最低1度、降水確率100パーセント。明後日はくもり、最高5度、最低2度、降水確率76パーセント。"
    );
  });
});
