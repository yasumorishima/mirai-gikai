import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { describeTiming, TIMINGS, timingOf } from "./place-timing";

const work = (billId: string, until: string | null, longTerm = false) => ({
  billId,
  until,
  longTerm,
});
const today = "2026-12-26";

describe("timingOf", () => {
  it("その場所の契約の、いちばん遅い期限で分ける", () => {
    const works = [
      work("a", "2022-03-31"),
      work("b", "2028-03-31"),
      work("x", "2040-01-01"),
    ];
    expect(timingOf({ billIds: ["a"] }, works, today).timing).toBe("past");
    expect(timingOf({ billIds: ["a", "b"] }, works, today)).toEqual({
      timing: "ahead",
      until: "2028-03-31",
      longTerm: false,
    });
    expect(
      timingOf({ billIds: ["b", "a"] }, [...works].reverse(), today).until
    ).toBe("2028-03-31");
  });
  it("期限の日までは「これから」、次の日から「過ぎた」", () => {
    expect(timingOf({ billIds: ["a"] }, [work("a", today)], today).timing).toBe(
      "ahead"
    );
    expect(
      timingOf({ billIds: ["a"] }, [work("a", today)], "2026-12-27").timing
    ).toBe("past");
  });
  it("平成に結んだ契約の期限も合わせて見る", () => {
    const place = {
      billIds: ["a"],
      older: { until: "2029-03-30", longTerm: true },
    };
    expect(timingOf(place, [work("a", "2028-03-31")], today)).toEqual({
      timing: "ahead",
      until: "2029-03-30",
      longTerm: true,
    });
    expect(timingOf(place, [], today).timing).toBe("ahead");
  });
  it("契約が無いか、日付が決まっていなければ、期限なし", () => {
    expect(timingOf({ billIds: ["a"] }, [], today).timing).toBe("none");
    expect(timingOf({ billIds: ["a"] }, [work("a", null)], today).timing).toBe(
      "none"
    );
  });
});

describe("describeTiming", () => {
  it("期限と、過ぎたかどうかを文で書く", () => {
    const base = { until: "2029-03-30", longTerm: false };
    expect(describeTiming({ ...base, timing: "ahead" })).toBe(
      "契約の期限は2029年3月30日"
    );
    expect(describeTiming({ ...base, timing: "past" })).toBe(
      "契約の期限は2029年3月30日（過ぎています）"
    );
    expect(
      describeTiming({ timing: "none", until: null, longTerm: false })
    ).toBe("期限の分かる契約はありません");
    expect(
      describeTiming({ ...base, longTerm: true, timing: "ahead" })
    ).toContain("手入れ");
  });
});

describe("印の色（globals.css）", () => {
  const css = readFileSync(
    join(__dirname, "../../../../app/globals.css"),
    "utf8"
  );
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5]
      .map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  it.each(TIMINGS)("$timing は、白い字が読める濃さ（4.5:1 以上）", ({
    timing,
  }) => {
    const colors = [
      ...css.matchAll(new RegExp(`--mirai-pin-${timing}: (#\\w{6})`, "g")),
    ].map((m) => m[1]);
    expect(colors).toHaveLength(2);
    for (const color of colors) {
      expect(1.05 / (luminance(color) + 0.05)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
