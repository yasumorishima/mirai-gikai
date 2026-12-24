import { describe, expect, it } from "vitest";
import {
  buildScheduleView,
  findNextPlenary,
  findOpenSession,
  formatDayLabel,
  slugToLookUp,
  type UpcomingSession,
} from "./council-schedule";

const r084: UpcomingSession = {
  slug: "r08-4",
  name: "令和8年第4回定例会",
  plenaries: [
    { date: "2026-12-15", time: null, label: "本会議 追加議案議決" },
    {
      date: "2026-10-29",
      time: "午前10時",
      label: "本会議（第1日）会期決定",
    },
    {
      date: "2026-12-15",
      time: "午前10時",
      label: "本会議（第5日）議案議決",
    },
  ],
};

const r091: UpcomingSession = {
  slug: "r09-1",
  name: "令和9年第1回定例会",
  plenaries: [
    {
      date: "2027-01-27",
      time: "午前10時",
      label: "本会議（第1日）会期決定",
    },
    { date: "2027-03-16", time: "午後2時", label: "本会議（第5日）予算議決" },
  ],
};

describe("findNextPlenary", () => {
  const next = (today: string) =>
    findNextPlenary(buildScheduleView([r084, r091], today), today);

  it("いちばん近い本会議の日と、あと何日かを返す", () => {
    expect(next("2026-12-24")).toEqual({
      dateLabel: "1月27日（水）",
      daysLeft: 34,
    });
  });

  it("今日が本会議の日なら 0 日", () => {
    expect(next("2026-12-15")).toEqual({
      dateLabel: "12月15日（火）",
      daysLeft: 0,
    });
  });

  it("これからの本会議が無ければ null", () => {
    expect(next("2027-03-17")).toBeNull();
  });
});

describe("findOpenSession", () => {
  const open = (today: string) =>
    findOpenSession(buildScheduleView([r084, r091], today))?.slug ?? null;

  it("初日から最後の本会議の日までは、その回を返す", () => {
    expect(open("2026-10-29")).toBe("r08-4");
    expect(open("2026-12-15")).toBe("r08-4");
    expect(open("2027-01-27")).toBe("r09-1");
  });

  it("会期の外では null", () => {
    expect(open("2026-12-24")).toBeNull();
  });
});

describe("formatDayLabel", () => {
  it("月日と曜日", () => {
    expect(formatDayLabel("2026-12-15")).toBe("12月15日（火）");
    expect(formatDayLabel("2027-01-27")).toBe("1月27日（水）");
  });
});

describe("buildScheduleView", () => {
  it("日の順に並べ、同じ日の本会議はまとめる（ページの順のまま）", () => {
    const [s] = buildScheduleView([r084], "2026-12-15");
    expect(s.days.map((d) => [d.date, d.state, d.items.length])).toEqual([
      ["2026-10-29", "past", 1],
      ["2026-12-15", "today", 2],
    ]);
    expect(s.days[1].items[0].label).toBe("本会議 追加議案議決");
    expect([s.start, s.end, s.status]).toEqual([
      "2026-10-29",
      "2026-12-15",
      "open",
    ]);
  });

  it("次の回は予定として出す", () => {
    const view = buildScheduleView([r084, r091], "2026-12-15");
    expect(view.map((v) => [v.slug, v.status])).toEqual([
      ["r08-4", "open"],
      ["r09-1", "upcoming"],
    ]);
    expect(view[1].days.every((d) => d.state === "future")).toBe(true);
  });

  it("最後の本会議の日を過ぎた回も、終わった回として最後に出す", () => {
    const view = buildScheduleView([r084, r091], "2026-12-16");
    expect(view.map((v) => [v.slug, v.status])).toEqual([
      ["r09-1", "upcoming"],
      ["r08-4", "closed"],
    ]);
    expect(view[1].days.every((d) => d.state === "past")).toBe(true);
  });

  it("並びは 開会中 → これから → 終わった回（市のページの順によらない）", () => {
    const r083: UpcomingSession = {
      slug: "r08-3",
      name: "令和8年第3回定例会",
      plenaries: [
        { date: "2026-09-07", time: "午前10時", label: "本会議（第1日）" },
        { date: "2026-09-25", time: "午前10時", label: "本会議（第5日）" },
      ],
    };
    expect(
      buildScheduleView([r083, r091, r084], "2026-12-01").map((v) => [
        v.slug,
        v.status,
      ])
    ).toEqual([
      ["r08-4", "open"],
      ["r09-1", "upcoming"],
      ["r08-3", "closed"],
    ]);
  });

  it("本会議が無い回は出さない", () => {
    expect(
      buildScheduleView(
        [{ slug: "r09-2", name: "x", plenaries: [] }],
        "2026-12-15"
      )
    ).toEqual([]);
  });

  it("今日が初日なら開会中", () => {
    const [s] = buildScheduleView([r084], "2026-10-29");
    expect([s.status, s.days[0].state]).toEqual(["open", "today"]);
  });

  it("本会議が1日しか載っていない回は、会期の終わりが分からないとする", () => {
    const [two] = buildScheduleView([r091], "2026-12-15");
    expect(two.periodUnknown).toBe(false);
    const [one] = buildScheduleView(
      [{ ...r091, plenaries: r091.plenaries.slice(0, 1) }],
      "2026-12-15"
    );
    expect([one.periodUnknown, one.start, one.end]).toEqual([
      true,
      "2027-01-27",
      "2027-01-27",
    ]);
  });

  it("入力が空なら空", () => {
    expect(buildScheduleView([], "2026-12-15")).toEqual([]);
  });
});

describe("slugToLookUp", () => {
  const shown = [{ slug: "r08-4" }, { slug: "r09-1" }];

  it("市の予定に無い回の slug を返す", () => {
    expect(slugToLookUp("r08-3", shown)).toBe("r08-3");
    expect(slugToLookUp("r02-r1", shown)).toBe("r02-r1");
  });

  it("市の予定に出ている回は読まない", () => {
    expect(slugToLookUp("r08-4", shown)).toBeNull();
  });

  it("slug の形でないもの・無いものは読まない", () => {
    expect(slugToLookUp(undefined, shown)).toBeNull();
    expect(slugToLookUp("", shown)).toBeNull();
    expect(slugToLookUp("xx", shown)).toBeNull();
    expect(slugToLookUp("r08-4; drop", shown)).toBeNull();
  });
});
