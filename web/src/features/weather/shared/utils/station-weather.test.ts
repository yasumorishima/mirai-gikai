import { describe, expect, it } from "vitest";
import {
  describeWeatherCode,
  parseStationWeather,
  weatherSentence,
} from "./station-weather";

const body = {
  current: { time: "2026-12-19T19:30", temperature_2m: 10.1, weather_code: 1 },
  daily: {
    time: ["2026-12-19", "2026-12-20"],
    weather_code: [2, 63],
    temperature_2m_max: [12.4, 7.9],
    temperature_2m_min: [7.9, 1.4],
    precipitation_probability_max: [4, 100],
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
    expect(describeWeatherCode(95)?.label).toBe("雷雨");
  });

  it("知らない番号は null", () => {
    expect(describeWeatherCode(4)).toBeNull();
    expect(describeWeatherCode(100)).toBeNull();
  });
});

describe("parseStationWeather", () => {
  it("いま・きょう・あすを取り出し、気温は丸める", () => {
    expect(parseStationWeather(body, "2026-12-19")).toEqual({
      observedAt: "19:30",
      now: { label: "晴れ", kind: "sunny", temperature: 10 },
      today: {
        label: "晴れ時々くもり",
        kind: "partly-cloudy",
        max: 12,
        min: 8,
        rain: 4,
      },
      tomorrow: { label: "雨", kind: "rain", max: 8, min: 1, rain: 100 },
    });
  });

  it("きょうの日付から数える（あすが無ければ null）", () => {
    const w = parseStationWeather(
      { ...body, current: { ...body.current, time: "2026-12-20T00:15" } },
      "2026-12-20"
    );
    expect(w?.today.label).toBe("雨");
    expect(w?.tomorrow).toBeNull();
  });

  it("いまの値が前の日のものなら null（日付をまたいだ古い答えを出さない）", () => {
    expect(parseStationWeather(body, "2026-12-20")).toBeNull();
  });

  it("きょうの日付が無い・形が違うときは null", () => {
    expect(parseStationWeather(body, "2026-12-21")).toBeNull();
    expect(parseStationWeather(null, "2026-12-19")).toBeNull();
    expect(parseStationWeather({ current: {} }, "2026-12-19")).toBeNull();
    expect(
      parseStationWeather(
        { ...body, current: { ...body.current, temperature_2m: null } },
        "2026-12-19"
      )
    ).toBeNull();
  });

  it("降水確率が無い日は null のまま", () => {
    const w = parseStationWeather(
      {
        ...body,
        daily: { ...body.daily, precipitation_probability_max: [null, null] },
      },
      "2026-12-19"
    );
    expect(w?.today.rain).toBeNull();
  });
});

describe("weatherSentence", () => {
  it("読み上げ用の文にする", () => {
    const w = parseStationWeather(body, "2026-12-19");
    if (!w) throw new Error("parse failed");
    expect(weatherSentence(w)).toBe(
      "横浜駅のあたりの天気。19:30の時点で、晴れ、10度。きょうは晴れ時々くもり、最高12度、最低8度、降水確率4パーセント。あすは雨、最高8度、最低1度、降水確率100パーセント。"
    );
  });
});
