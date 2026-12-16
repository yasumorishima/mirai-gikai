import { describe, expect, it } from "vitest";
import type { BillVote, FactionVote } from "../types/bill-vote";
import {
  committeeReportNote,
  isBeforeVoteRecords,
  isUnanimous,
  minorityFactions,
  motionLabel,
  orderVotes,
  summarizeFaction,
  voteDateLabel,
  voteHeadline,
} from "./bill-vote-summary";

function faction(
  abbr: string,
  yes: number,
  no: number,
  absent = 0
): FactionVote {
  return {
    abbr,
    name: `${abbr}会派`,
    for: yes,
    against: no,
    absent,
    excluded: 0,
  };
}

function vote(overrides: Partial<BillVote> = {}): BillVote {
  return {
    motion: "main",
    proposers: null,
    result: "原案可決",
    committeeReport: "原案可決",
    factions: [faction("自", 30, 0), faction("共", 0, 5)],
    date: "2024-12-20",
    sourceUrl: "https://www.city.yokohama.lg.jp/example.pdf",
    ...overrides,
  };
}

describe("summarizeFaction", () => {
  it("賛成だけなら賛成", () => {
    expect(summarizeFaction(faction("自", 30, 0, 1)).label).toBe("賛成");
  });
  it("反対だけなら反対", () => {
    expect(summarizeFaction(faction("共", 0, 5)).kind).toBe("against");
  });
  it("両方いれば人数つきで分かれた", () => {
    expect(summarizeFaction(faction("無", 4, 1)).label).toBe(
      "分かれた（賛成4・反対1）"
    );
  });
  it("誰も加わっていなければ欠席", () => {
    expect(summarizeFaction(faction("太", 0, 0, 1)).kind).toBe("absent");
  });
});

describe("voteHeadline", () => {
  it("反対がいなければ全会一致", () => {
    const v = vote({ factions: [faction("自", 30, 0), faction("公", 15, 0)] });
    expect(isUnanimous(v)).toBe(true);
    expect(voteHeadline(v)).toBe("全会一致で原案可決");
  });
  it("反対がいれば人数を出す", () => {
    expect(voteHeadline(vote())).toBe("原案可決（賛成30・反対5）");
  });
  it("委員会の報告が不採択なら、何への賛成かを書く", () => {
    const v = vote({ result: "不採択", committeeReport: "不採択" });
    expect(voteHeadline(v)).toBe("不採択（賛成30・反対5）");
    expect(committeeReportNote(v)).toContain("「不採択」に賛成した");
    const { listed, othersNote } = minorityFactions(v);
    expect(listed.map((f) => f.label)).toEqual(["「不採択」に反対"]);
    expect(othersNote).toBe("ほかの会派は「不採択」に賛成でした。");
  });
  it("報告が可決側なら説明は付けない", () => {
    expect(committeeReportNote(vote())).toBeNull();
  });
  it("委員会の報告が無い否決は議案そのものへの賛否", () => {
    const v = vote({ result: "否決", committeeReport: null });
    expect(voteHeadline(v)).toBe("否決（賛成30・反対5）");
    expect(committeeReportNote(v)).toBeNull();
  });
});

describe("motionLabel", () => {
  it("議案そのものは null", () => {
    expect(motionLabel(vote())).toBeNull();
  });
  it("修正の動議は提出した会派を添える", () => {
    expect(
      motionLabel(vote({ motion: "amendment", proposers: "共産党" }))
    ).toBe("修正の動議（提出：共産党）");
  });
  it("組み替えの動議", () => {
    expect(motionLabel(vote({ motion: "rearrangement" }))).toBe(
      "予算の組み替えを求める動議"
    );
  });
});

describe("orderVotes", () => {
  it("議案そのものを先にする", () => {
    const a = vote({ motion: "amendment" });
    const m = vote();
    expect(orderVotes([a, m])).toEqual([m, a]);
  });
});

describe("voteDateLabel", () => {
  it("日付を本会議の日として書く", () => {
    expect(voteDateLabel("2024-03-05")).toBe("2024年3月5日の本会議");
  });
});

describe("isBeforeVoteRecords", () => {
  it("2020年9月より前に始まった会期の議案は一覧が無い時期", () => {
    expect(isBeforeVoteRecords("2020-06-05", "市第1号議案")).toBe(true);
  });
  it("令和2年第3回定例会（2020年9月）からは対象", () => {
    expect(isBeforeVoteRecords("2020-09-04", "市第1号議案")).toBe(false);
  });
  it("報告は採決しないので出さない", () => {
    expect(isBeforeVoteRecords("2020-06-05", "市報第3号")).toBe(false);
  });
  it("会期が分からなければ判定しない", () => {
    expect(isBeforeVoteRecords(null, "請願第1号")).toBe(false);
  });
});

describe("minorityFactions", () => {
  it("賛成が多ければ、賛成でなかった会派を並べる", () => {
    const v = vote({
      factions: [
        faction("自", 30, 0),
        faction("共", 0, 5),
        faction("無", 1, 1),
      ],
    });
    const { listed, othersNote } = minorityFactions(v);
    expect(listed.map((f) => f.kind)).toEqual(["against", "split"]);
    expect(othersNote).toBe("ほかの会派は賛成でした。");
  });
  it("反対が多ければ（否決された動議など）、反対でなかった会派を並べる", () => {
    const v = vote({
      motion: "amendment",
      result: "否決",
      factions: [
        faction("自", 0, 30),
        faction("共", 5, 0),
        faction("太", 0, 0, 1),
      ],
    });
    const { listed, othersNote } = minorityFactions(v);
    expect(listed.map((f) => f.kind)).toEqual(["for", "absent"]);
    expect(othersNote).toBe("ほかの会派は反対でした。");
  });
});
