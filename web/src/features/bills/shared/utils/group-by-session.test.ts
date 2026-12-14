import { describe, expect, it } from "vitest";
import { groupConsecutiveBySession } from "./group-by-session";

describe("groupConsecutiveBySession", () => {
  it("続けて同じ定例会の議案をまとめ、並びは変えない", () => {
    const bills = [
      { id: "1", council_session_id: "s4" },
      { id: "2", council_session_id: "s4" },
      { id: "3", council_session_id: "s3" },
      { id: "4", council_session_id: null },
    ];
    expect(groupConsecutiveBySession(bills)).toEqual([
      { sessionId: "s4", bills: [bills[0], bills[1]] },
      { sessionId: "s3", bills: [bills[2]] },
      { sessionId: null, bills: [bills[3]] },
    ]);
  });

  it("空なら空", () => {
    expect(groupConsecutiveBySession([])).toEqual([]);
  });
});
