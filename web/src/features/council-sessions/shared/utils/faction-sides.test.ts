import { describe, expect, it } from "vitest";
import type { BillVote } from "@/features/bills/shared/types/bill-vote";
import {
  buildFactionSides,
  factionNameLabel,
  factionSidesLabel,
  sameSideNames,
} from "./faction-sides";

function vote(
  factions: [name: string, yes: number, no: number][],
  extra: Partial<BillVote> = {}
): BillVote {
  return {
    motion: "main",
    proposers: null,
    result: "原案可決",
    committeeReport: null,
    factions: factions.map(([name, yes, no]) => ({
      abbr: name.slice(0, 1),
      name,
      for: yes,
      against: no,
      absent: yes + no === 0 ? 1 : 0,
      excluded: 0,
    })),
    date: "2026-12-15",
    sourceUrl: "https://example.com/v.pdf",
    ...extra,
  };
}

const row = (label: string, bills: string[]) => ({
  label,
  count: bills.length,
  split: 0,
  bills,
});

function build(
  rows: ReturnType<typeof row>[],
  votes: Record<string, BillVote[]>
) {
  return buildFactionSides(rows, (id) => votes[id] ?? []);
}

describe("buildFactionSides", () => {
  it("少ない側に回った議案を数える（反対多数で否決なら、賛成した会派）", () => {
    const sides = build([row("可決", ["a"]), row("否決", ["b"])], {
      a: [
        vote([
          ["甲横浜市会議員団", 30, 0],
          ["乙", 0, 5],
        ]),
      ],
      b: [
        vote([
          ["甲横浜市会議員団", 0, 30],
          ["乙", 5, 0],
        ]),
      ],
    });
    expect(sides).toEqual([
      {
        name: "甲",
        people: 30,
        separate: false,
        voted: 2,
        otherSide: [],
        partial: 0,
      },
      {
        name: "乙",
        people: 5,
        separate: false,
        voted: 2,
        otherSide: ["a", "b"],
        partial: 0,
      },
    ]);
  });

  it("欠席は加わった件数に入れず、会派の中で分かれたら一部と数える", () => {
    const sides = build([row("可決", ["a", "b"])], {
      a: [
        vote([
          ["甲", 30, 0],
          ["乙", 1, 1],
          ["丙", 0, 0],
        ]),
      ],
      b: [
        vote([
          ["甲", 30, 0],
          ["乙", 2, 0],
          ["丙", 0, 1],
        ]),
      ],
    });
    expect(sides[1]).toMatchObject({ voted: 2, otherSide: ["a"], partial: 1 });
    expect(sides[2]).toMatchObject({ voted: 1, otherSide: ["b"], partial: 0 });
  });

  it("同じ名前の列は 1 つの採決として数える", () => {
    const sides = build([row("可決", ["a"])], {
      a: [
        vote([
          ["甲", 30, 0],
          ["無所属", 1, 0],
          ["無所属", 0, 1],
          ["無所属", 1, 0],
        ]),
      ],
    });
    expect(sides[1]).toEqual({
      name: "無所属",
      people: 3,
      separate: true,
      voted: 1,
      otherSide: ["a"],
      partial: 1,
    });
  });

  it("委員会の「不採択」の報告に反対した（採択を求めた）会派を違う側に数える", () => {
    const sides = build([row("不採択", ["a"])], {
      a: [
        vote(
          [
            ["甲", 30, 0],
            ["乙", 0, 5],
          ],
          {
            result: "不採択",
            committeeReport: "不採択",
          }
        ),
      ],
    });
    expect(sides.map((s) => s.otherSide)).toEqual([[], ["a"]]);
  });

  it("新しい採決で数え、動議・決まっていない議案・賛否の無い議案は数えない", () => {
    const sides = build(
      [row("不採択", ["a"]), row("継続審査", ["b"]), row("了承", ["c"])],
      {
        a: [
          vote(
            [
              ["甲", 30, 0],
              ["乙", 0, 5],
            ],
            { date: "2026-12-01" }
          ),
          vote([
            ["甲", 30, 0],
            ["乙", 5, 0],
          ]),
          vote(
            [
              ["甲", 30, 0],
              ["乙", 0, 5],
            ],
            { motion: "amendment" }
          ),
        ],
        b: [
          vote([
            ["甲", 30, 0],
            ["乙", 0, 5],
          ]),
        ],
      }
    );
    expect(sides).toEqual([
      {
        name: "甲",
        people: 30,
        separate: false,
        voted: 1,
        otherSide: [],
        partial: 0,
      },
      {
        name: "乙",
        people: 5,
        separate: false,
        voted: 1,
        otherSide: [],
        partial: 0,
      },
    ]);
  });
});

describe("会派の行の文", () => {
  const side = {
    name: "乙",
    people: 5,
    separate: false,
    voted: 65,
    otherSide: ["a", "b"],
    partial: 0,
  };
  const separate = { ...side, name: "無所属", people: 3, separate: true };

  it("名前に人数を添え、別々の議員をまとめた行はそう書く", () => {
    expect(factionNameLabel(side)).toBe("乙（5人）");
    expect(factionNameLabel(separate)).toBe("無所属（別々の3人）");
  });

  it("加わった件数と違う側の件数を書き、全員でなかった分があれば添える", () => {
    expect(factionSidesLabel(side)).toBe(
      "加わった採決65件のうち、結果と違う側が2件"
    );
    expect(factionSidesLabel({ ...side, partial: 1 })).toContain(
      "（1件は一部の議員だけ）"
    );
    expect(factionSidesLabel({ ...separate, partial: 1 })).toContain(
      "（1件は3人のうち一部だけ）"
    );
  });

  it("いつも同じ側だった会派は、加わらなかった採決があれば加わった数を添える", () => {
    expect(sameSideNames([side, { ...separate, voted: 2 }], 65)).toBe(
      "乙、無所属（加わったのは2件）"
    );
  });
});
