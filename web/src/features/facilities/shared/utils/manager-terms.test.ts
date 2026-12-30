import { describe, expect, it } from "vitest";
import { managerPeriodOf, otherTermsOf } from "./manager-terms";

const row = (facility: string, from: string | null, until: string) => ({
  facility,
  manager: `${facility}の団体`,
  from,
  until,
});
const bills = [
  { billId: "a", rows: [row("公会堂", "2021-04-01", "2026-03-31")] },
  {
    billId: "b",
    rows: [
      row("公会堂", "2026-04-01", "2031-03-31"),
      row("会館", "2026-04-01", "2031-03-31"),
    ],
  },
  { billId: "c", rows: [row("会館", null, "2029-03-31")] },
];

describe("managerPeriodOf", () => {
  it("どの施設も同じ期間なら、その期間", () => {
    expect(managerPeriodOf(bills[1])).toEqual({
      from: "2026-04-01",
      until: "2031-03-31",
    });
  });
  it("始まる日が無い・施設で違う・議案が無いときは null", () => {
    expect(managerPeriodOf(bills[2])).toBeNull();
    expect(
      managerPeriodOf({
        billId: "d",
        rows: [...bills[0].rows, ...bills[1].rows],
      })
    ).toBeNull();
    expect(managerPeriodOf(undefined)).toBeNull();
  });
});

describe("otherTermsOf", () => {
  it("同じ施設のほかの議案を、新しいものから並べる", () => {
    expect(otherTermsOf(bills, "b").map((t) => t.billId)).toEqual(["c", "a"]);
    expect(otherTermsOf(bills, "a").map((t) => t.facility)).toEqual(["公会堂"]);
  });
  it("施設の多い議案・表に無い議案は空", () => {
    const many = {
      billId: "m",
      rows: ["公会堂", "会館", "広場", "橋"].map((n) =>
        row(n, null, "2030-03-31")
      ),
    };
    expect(otherTermsOf([...bills, many], "m")).toEqual([]);
    expect(otherTermsOf(bills, "x")).toEqual([]);
  });
});
