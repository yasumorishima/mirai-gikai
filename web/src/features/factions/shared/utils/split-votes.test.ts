import { describe, expect, it } from "vitest";
import type {
  BillVote,
  FactionVote,
} from "@/features/bills/shared/types/bill-vote";
import { lastMainVote, splitVoteSides } from "./split-votes";

const faction = (name: string, yes: number, no: number): FactionVote => ({
  abbr: name[0],
  name,
  for: yes,
  against: no,
  absent: 0,
  excluded: 0,
});

const vote = (
  factions: FactionVote[],
  rest: Partial<BillVote> = {}
): BillVote => ({
  motion: "main",
  proposers: null,
  result: "原案可決",
  committeeReport: "原案可決",
  factions,
  date: "2026-12-15",
  sourceUrl: "",
  ...rest,
});

describe("splitVoteSides", () => {
  it("会派を賛成と反対に分け、人数を添える", () => {
    expect(
      splitVoteSides(
        vote([faction("A党横浜市会議員団", 5, 0), faction("B党", 0, 1)])
      )
    ).toEqual({
      yes: { label: "賛成", people: 5, factions: ["A党（5人）"] },
      no: { label: "反対", people: 1, factions: ["B党（1人）"] },
    });
  });

  it("会派の中で分かれたら両方に出し、同じ名前の列は 1 つにまとめる", () => {
    const { yes, no } = splitVoteSides(
      vote([
        faction("A党", 4, 1),
        faction("無所属", 1, 0),
        faction("無所属", 0, 1),
      ])
    );
    expect(yes.factions).toEqual([
      "A党（5人のうち4人）",
      "無所属（別々の2人のうち1人）",
    ]);
    expect(no.factions).toEqual([
      "A党（5人のうち1人）",
      "無所属（別々の2人のうち1人）",
    ]);
  });

  it("委員会の報告が不採択なら、反対は採択を求めた側だと書く", () => {
    const { yes, no } = splitVoteSides(
      vote([faction("A党", 5, 0), faction("B党", 0, 1)], {
        committeeReport: "不採択",
        result: "不採択",
      })
    );
    expect(yes.label).toBe("委員会の「不採択」に賛成");
    expect(no.label).toBe("委員会の「不採択」に反対（採択を求めた）");
  });
});

describe("lastMainVote", () => {
  it("動議を除き、いちばん新しい採決を選ぶ", () => {
    const old = vote([], { date: "2026-01-01" });
    const last = vote([], { date: "2026-02-01" });
    const motion = vote([], { date: "2026-03-01", motion: "amendment" });
    expect(lastMainVote([last, old, motion])).toBe(last);
    expect(lastMainVote([motion])).toBeNull();
  });
});
