import { describe, expect, it } from "vitest";
import type { SessionResult } from "../types/session-result";
import {
  findLatestResults,
  foldedResultsLine,
  petitionNote,
  pickMainResults,
} from "./latest-results";

const row = (label: string, count: number) => ({
  label,
  count,
  split: 0,
  bills: Array.from({ length: count }, (_, i) => `${label}${i}`),
});
const result = (...rows: ReturnType<typeof row>[]): SessionResult => ({
  total: rows.reduce((sum, r) => sum + r.count, 0),
  results: rows,
  voted: rows.reduce((sum, r) => sum + r.count, 0),
  split: 0,
});
const session = (
  slug: string | null,
  start_date: string,
  end_date: string | null
) => ({ slug, start_date, end_date });

const sessions = [
  session("r08-3", "2026-09-09", "2026-10-20"),
  session("r08-4", "2026-10-29", "2026-12-15"),
  session("r09-1", "2027-01-28", "2027-03-24"),
];
const find = (results: Record<string, SessionResult>, today: string) =>
  findLatestResults(sessions, (slug) => results[slug ?? ""] ?? null, today)
    ?.slug ?? null;

describe("findLatestResults", () => {
  const done = {
    "r08-3": result(row("可決", 2)),
    "r08-4": result(row("可決", 3)),
  };

  it("終わった回のいちばん新しいもの（開会中・これからの回は選ばない）", () => {
    expect(find(done, "2026-12-23")).toBe("r08-4");
    expect(find(done, "2026-12-15")).toBe("r08-3");
    expect(find(done, "2027-02-01")).toBe("r08-4");
  });

  it("結果がまだの議案がある回・まとめの無い回は飛ばす", () => {
    const pending = result(row("可決", 3), row("結果待ち", 1));
    expect(find({ ...done, "r08-4": pending }, "2026-12-23")).toBe("r08-3");
    expect(find({ "r08-3": done["r08-3"] }, "2026-12-23")).toBe("r08-3");
    expect(find({}, "2026-12-23")).toBeNull();
  });
});

describe("findLatestResults（賛否・会期の抜け）", () => {
  const full = result(row("可決", 10));

  it("賛否が半分より多く分かるまでは、前の回を出す", () => {
    const at = (voted: number) =>
      find({ "r08-3": full, "r08-4": { ...full, voted } }, "2026-12-23");
    expect(at(0)).toBe("r08-3");
    expect(at(5)).toBe("r08-3");
    expect(at(6)).toBe("r08-4");
  });

  it("最終日が分からない回・slug の無い回・議案の無い回は選ばない", () => {
    const pick = (s: ReturnType<typeof session>, r = full) =>
      findLatestResults([s], () => r, "2026-12-23");
    expect(pick(session("x", "2026-10-29", null))).toBeNull();
    expect(pick(session(null, "2026-10-29", "2026-12-15"))).toBeNull();
    expect(pick(session("x", "2026-10-29", "2026-12-15"), result())).toBeNull();
  });
});

describe("petitionNote", () => {
  it("採択・不採択がある回だけ説明を返す", () => {
    expect(petitionNote([row("可決", 1), row("不採択", 1)])).toContain("請願");
    expect(petitionNote([row("可決", 1)])).toBeNull();
  });
});

describe("pickMainResults", () => {
  const rows = [row("可決", 5), row("不採択", 2), row("了承", 1)];

  it("先頭から決めた数だけ出し、残りは一文にまとめる", () => {
    const { main, restNote } = pickMainResults(rows, 1);
    expect(main.map((r) => r.label)).toEqual(["可決"]);
    expect(restNote).toBe("ほかに、不採択2件、了承1件");
  });

  it("残りが無ければ一文も無い", () => {
    expect(pickMainResults(rows, 3).restNote).toBeNull();
  });

  it("残りに全会一致でなかった議案があれば、数を添える", () => {
    const rest = { ...row("採択", 1), split: 1 };
    expect(pickMainResults([...rows, rest], 3).restNote).toBe(
      "ほかに、採択1件（うち全会一致でなかった議案は1件）"
    );
  });
});

describe("foldedResultsLine", () => {
  const rows = result(row("可決", 5), row("不採択", 2), row("了承", 1));

  it("多い結果だけを並べ、残りがあれば「など」を付ける", () => {
    expect(foldedResultsLine(rows, 2)).toBe(
      "8件のうち、可決5件、請願の不採択2件など"
    );
    expect(foldedResultsLine(rows, 3)).toBe(
      "8件のうち、可決5件、請願の不採択2件、了承1件"
    );
  });
});
