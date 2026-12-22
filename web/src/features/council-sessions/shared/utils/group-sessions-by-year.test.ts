import { describe, expect, it } from "vitest";
import type { CouncilSession } from "../types";
import { groupSessionsByYear, withWesternYear } from "./group-sessions-by-year";

function s(
  id: string,
  name: string,
  start: string,
  slug: string | null = id
): CouncilSession {
  return {
    id,
    name,
    slug,
    council_url: null,
    start_date: start,
    end_date: null,
    is_active: false,
    created_at: "",
    updated_at: "",
  };
}

describe("groupSessionsByYear", () => {
  it("新しい年が先、年の中は第1回から", () => {
    const groups = groupSessionsByYear([
      s("r08-4", "令和8年第4回定例会", "2026-10-29"),
      s("r08-1", "令和8年第1回定例会", "2026-02-01"),
      s("r07-4", "令和7年第4回定例会", "2025-11-01"),
      s("r08-2", "令和8年第2回定例会", "2026-05-20"),
    ]);
    expect(groups.map((g) => g.year)).toEqual(["令和8年", "令和7年"]);
    expect(groups[0].sessions.map((x) => x.label)).toEqual([
      "第1回",
      "第2回",
      "第4回",
    ]);
    expect(groups[0].sessions[2]).toEqual({
      label: "第4回",
      name: "令和8年第4回定例会",
      slug: "r08-4",
    });
  });

  it("臨時会と元年を扱い、slug の無いものは外す", () => {
    const groups = groupSessionsByYear([
      s("r02-r1", "令和2年第1回臨時会", "2020-04-30"),
      s("r02-1", "令和2年第1回定例会", "2020-02-01"),
      s("r01-2", "令和元年第2回定例会", "2019-05-20"),
      s("x", "令和元年第3回定例会", "2019-09-01", null),
    ]);
    expect(groups.map((g) => g.year)).toEqual(["令和2年", "令和元年"]);
    expect(groups[0].sessions.map((x) => x.label)).toEqual(["第1回", "臨時会"]);
    expect(groups[1].sessions).toHaveLength(1);
  });

  it("臨時会が 2 つある年は番号をつける", () => {
    const groups = groupSessionsByYear([
      s("a", "令和3年第1回臨時会", "2021-05-01"),
      s("b", "令和3年第2回臨時会", "2021-08-01"),
    ]);
    expect(groups[0].sessions.map((x) => x.label)).toEqual([
      "臨時会1",
      "臨時会2",
    ]);
  });

  it("元号の無い名前は開始日の令和の年に入り、平成も扱う", () => {
    const groups = groupSessionsByYear([
      s("a", "令和8年第1回定例会", "2026-02-01"),
      s("b", "特別な会議", "2026-07-01"),
      s("c", "平成31年第1回定例会", "2019-02-01"),
    ]);
    expect(groups.map((g) => g.year)).toEqual(["令和8年", "平成31年"]);
    expect(groups[0].sessions.map((x) => x.label)).toEqual([
      "第1回",
      "特別な会議",
    ]);
  });

  it("空なら空", () => {
    expect(groupSessionsByYear([])).toEqual([]);
  });
});

describe("withWesternYear", () => {
  it("和暦に西暦を添える", () => {
    expect(withWesternYear("令和8年")).toBe("令和8年（2026年）");
    expect(withWesternYear("令和元年")).toBe("令和元年（2019年）");
    expect(withWesternYear("平成31年")).toBe("平成31年（2019年）");
  });

  it("定例会の名前にも、年のあとに添える（もう付いていれば重ねない）", () => {
    expect(withWesternYear("令和8年第4回定例会")).toBe(
      "令和8年（2026年）第4回定例会"
    );
    expect(withWesternYear("令和8年（2026年）第4回定例会")).toBe(
      "令和8年（2026年）第4回定例会"
    );
  });

  it("和暦でなければそのまま", () => {
    expect(withWesternYear("2018年")).toBe("2018年");
  });
});
