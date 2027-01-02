import { describe, expect, it } from "vitest";
import {
  computeSummaryProgress,
  sessionCountText,
  summaryProgressLine,
  waitingSessionNote,
} from "./summary-progress";

const sessions = [
  { id: "s1", name: "令和8年第2回定例会", start_date: "2026-05-01" },
  { id: "s2", name: "令和8年第3回定例会", start_date: "2026-09-01" },
  { id: "s3", name: "令和8年第4回定例会", start_date: "2026-12-01" },
  { id: "s0", name: "議案の無い会期", start_date: "2027-01-01" },
];
const bills = (sid: string, done: number, todo: number) => [
  ...Array.from({ length: done }, () => ({
    council_session_id: sid,
    publish_status: "published",
  })),
  ...Array.from({ length: todo }, () => ({
    council_session_id: sid,
    publish_status: "draft",
  })),
];

describe("computeSummaryProgress", () => {
  it("新しい方から全部そろった会期と、作成中の会期を返す", () => {
    const p = computeSummaryProgress(sessions, [
      ...bills("s3", 68, 0),
      ...bills("s2", 1, 64),
      ...bills("s1", 0, 50),
      { council_session_id: null, publish_status: "published" },
    ]);
    expect(p).toEqual({
      total: 184,
      summarized: 70,
      oldestSessionName: "令和8年第2回定例会",
      newestSessionName: "令和8年第4回定例会",
      completeSinceName: "令和8年第4回定例会",
      inProgress: { name: "令和8年第3回定例会", done: 1, total: 65 },
      waiting: [
        { name: "令和8年第3回定例会", done: 1, total: 65 },
        { name: "令和8年第2回定例会", done: 0, total: 50 },
      ],
    });
  });

  it("いちばん新しい会期が途中なら、全部そろった会期は無い", () => {
    const p = computeSummaryProgress(sessions, [
      ...bills("s3", 10, 58),
      ...bills("s2", 65, 0),
    ]);
    expect(p.completeSinceName).toBeNull();
    expect(p.inProgress).toEqual({
      name: "令和8年第4回定例会",
      done: 10,
      total: 68,
    });
  });

  it("全部そろっていれば作成中は無い", () => {
    const p = computeSummaryProgress(sessions, [
      ...bills("s3", 2, 0),
      ...bills("s1", 3, 0),
    ]);
    expect(p.inProgress).toBeNull();
    expect(p.completeSinceName).toBe("令和8年第2回定例会");
    expect(p.summarized).toBe(p.total);
  });

  it("議案が無ければ 0 件", () => {
    const p = computeSummaryProgress(sessions, []);
    expect(p.total).toBe(0);
    expect(p.newestSessionName).toBeNull();
    expect(p.inProgress).toBeNull();
  });
});

describe("summaryProgressLine", () => {
  it("全部そろっていれば「すべてに」と書く", () => {
    expect(summaryProgressLine({ total: 2126, summarized: 2126 })).toBe(
      "2,126件の議案すべてに要約があります。"
    );
  });

  it("途中なら、要約がある数を書く", () => {
    expect(summaryProgressLine({ total: 2130, summarized: 2126 })).toBe(
      "2,130件の議案のうち、2,126件に要約があります。"
    );
  });

  it("読めないとき・議案が無いときは何も書かない", () => {
    expect(summaryProgressLine(null)).toBe("");
    expect(summaryProgressLine({ total: 0, summarized: 0 })).toBe("");
  });
});

describe("要約がまだの議案がある定例会の数", () => {
  const progress = {
    waiting: [
      { name: "令和9年第1回臨時会", done: 0, total: 4 },
      { name: "令和9年第1回定例会", done: 30, total: 103 },
    ],
  };

  it("要約がまだの議案がある回を、新しい順にすべて返す", () => {
    const p = computeSummaryProgress(sessions, [
      ...bills("s3", 0, 2),
      ...bills("s1", 3, 1),
    ]);
    expect(p.waiting.map((s) => [s.done, s.total])).toEqual([
      [0, 2],
      [3, 4],
    ]);
  });

  it("その回なら、いちばん新しい回でなくても、出された数を書く", () => {
    expect(sessionCountText("令和9年第1回定例会", 30, progress)).toBe(
      "103件のうち、要約ができた30件"
    );
  });

  it("そろっている回は「全◯件」", () => {
    expect(sessionCountText("令和8年第4回定例会", 70, progress)).toBe("全70件");
  });

  it("読めないときは「全」と書かない", () => {
    expect(sessionCountText("令和9年第1回定例会", 30, null)).toBe(
      "30件を載せています"
    );
  });

  it("一覧の文は、まだの回のぶんだけ", () => {
    expect(waitingSessionNote(progress)).toBe(
      "令和9年第1回臨時会は、要約がまだなので載せていません。令和9年第1回定例会は、要約がまだの73件を数えていません。"
    );
    expect(waitingSessionNote({ waiting: [] })).toBe("");
    expect(waitingSessionNote(null)).toBe("");
  });
});
