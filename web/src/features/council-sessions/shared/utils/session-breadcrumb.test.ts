import { describe, expect, it } from "vitest";
import { buildSessionBreadcrumb } from "./session-breadcrumb";

const session = { name: "令和8年第4回定例会", slug: "r08-4" };

describe("buildSessionBreadcrumb", () => {
  it("議案のページは トップ › 定例会 › この議案 で、定例会は一覧へのリンク", () => {
    expect(buildSessionBreadcrumb(session, "bill")).toEqual([
      { label: "トップ", href: "/" },
      { label: "令和8年（2026年）第4回定例会", href: "/sessions/r08-4/bills" },
      { label: "この議案" },
    ]);
  });

  it("定例会の一覧は トップ › 定例会 で、定例会はリンクにしない", () => {
    expect(buildSessionBreadcrumb(session, "session")).toEqual([
      { label: "トップ", href: "/" },
      { label: "令和8年（2026年）第4回定例会" },
    ]);
  });

  it("定例会が分からない議案は トップ › この議案", () => {
    expect(buildSessionBreadcrumb(null, "bill")).toEqual([
      { label: "トップ", href: "/" },
      { label: "この議案" },
    ]);
  });

  it("slug の無い定例会はリンクにしない", () => {
    expect(
      buildSessionBreadcrumb({ name: "令和8年第4回定例会", slug: null }, "bill")
    ).toEqual([
      { label: "トップ", href: "/" },
      { label: "令和8年（2026年）第4回定例会" },
      { label: "この議案" },
    ]);
  });
});
