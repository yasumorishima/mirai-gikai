import { describe, expect, it } from "vitest";
import type { BillVote } from "@/features/bills/shared/types/bill-vote";
import { groupVotes } from "./vote-groups";

const vote = (
  factions: [name: string, yes: number, no: number][],
  rest: Partial<BillVote> = {}
): BillVote => ({
  motion: "main",
  proposers: null,
  result: "原案可決",
  committeeReport: null,
  factions: factions.map(([name, yes, no]) => ({
    abbr: name[0],
    name,
    for: yes,
    against: no,
    absent: 0,
    excluded: 0,
  })),
  date: "2026-12-15",
  sourceUrl: "",
  ...rest,
});

const item = (id: string, v: BillVote) => ({ id, vote: v });

describe("groupVotes", () => {
  it("同じ会派が同じ側なら、欠席で人数が違っても 1 つにまとめ、人数は幅で書く", () => {
    const groups = groupVotes([
      item(
        "1",
        vote([
          ["甲", 29, 0],
          ["乙", 0, 5],
        ])
      ),
      item(
        "2",
        vote([
          ["甲", 30, 0],
          ["乙", 5, 0],
          ["丙", 0, 1],
        ])
      ),
      item(
        "3",
        vote([
          ["甲", 30, 0],
          ["乙", 0, 5],
        ])
      ),
    ]);
    expect(groups.map((g) => g.items.map((i) => i.id))).toEqual([
      ["1", "3"],
      ["2"],
    ]);
    expect(groups[0]).toMatchObject({
      minorityLabel: "反対した会派",
      minority: { people: 5, factions: ["乙（5人）"] },
      yesPeople: "29〜30",
      noPeople: "5",
      minorityVaries: false,
      majorityVaries: true,
    });
    expect(groups[1].majorityVaries).toBe(false);
  });

  it("会派の中で分かれた人数が違えば、分ける", () => {
    const groups = groupVotes([
      item(
        "1",
        vote([
          ["甲", 30, 0],
          ["乙", 3, 2],
        ])
      ),
      item(
        "2",
        vote([
          ["甲", 30, 0],
          ["乙", 4, 1],
        ])
      ),
    ]);
    expect(groups).toHaveLength(2);
    expect(groups[0].minority.factions).toEqual(["乙（5人のうち2人）"]);
    // 乙は両方の側にいるので、「ほかの会派」に数えない
    expect(groups[0].othersNote).toBe("ほかの1会派は賛成");
  });

  it("反対が多ければ「賛成した会派」、不採択の報告に反対した側は「採択を求めた会派」", () => {
    const labels = groupVotes([
      item(
        "1",
        vote([
          ["甲", 0, 30],
          ["乙", 5, 0],
        ])
      ),
      item(
        "2",
        vote(
          [
            ["甲", 30, 0],
            ["乙", 0, 5],
          ],
          { committeeReport: "不採択", result: "不採択" }
        )
      ),
    ]).map((g) => [g.minorityLabel, g.minority.factions[0], g.othersNote]);
    expect(labels).toEqual([
      ["賛成した会派", "乙（5人）", "ほかの1会派は反対"],
      ["採択を求めた会派", "乙（5人）", "ほかの1会派は「不採択」に賛成"],
    ]);
  });

  it("合計が同じでも会派の人数が違えば知らせ、いちばん多かった形を出す", () => {
    const v = (a: number, b: number) =>
      vote([
        ["甲", a, 0],
        ["乙", b, 0],
        ["丙", 0, 1],
      ]);
    const [group] = groupVotes([
      item("1", v(33, 14)),
      item("2", v(34, 13)),
      item("3", v(34, 13)),
    ]);
    expect(group).toMatchObject({
      yesPeople: "47",
      majorityVaries: true,
      minorityVaries: false,
      majority: { factions: ["甲（34人）", "乙（13人）"] },
    });
  });

  it("全員が欠席した会派がいれば別の分かれ方、「否決」の報告に反対した側は「可決を求めた会派」", () => {
    const groups = groupVotes([
      item(
        "1",
        vote([
          ["甲", 30, 0],
          ["乙", 0, 5],
          ["丙", 0, 0],
        ])
      ),
      item(
        "2",
        vote(
          [
            ["甲", 30, 0],
            ["乙", 0, 5],
            ["丙", 0, 0],
          ],
          { committeeReport: "否決", result: "否決" }
        )
      ),
      item(
        "3",
        vote([
          ["甲", 30, 0],
          ["乙", 0, 5],
          ["丙", 1, 0],
        ])
      ),
    ]);
    expect(groups.map((g) => g.minorityLabel)).toEqual([
      "反対した会派",
      "可決を求めた会派",
      "反対した会派",
    ]);
  });
});
