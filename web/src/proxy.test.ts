import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { siteConfig } from "./config/site.config";
import { DIFFICULTY_COOKIE_NAME } from "./features/bill-difficulty/shared/types";
import {
  config,
  isHtmlAcceptHeader,
  isValidDifficultyLevel,
  proxy,
} from "./proxy";

/** 議案のページを開いたとき、中で振り分けた先（振り分けないなら null） */
async function sentTo(path: string, cookie = ""): Promise<string | null> {
  const response = await proxy(
    new NextRequest(`https://example.com${path}`, { headers: { cookie } })
  );
  const to = response.headers.get("x-middleware-rewrite");
  return to && new URL(to).pathname;
}

describe("「詳しく」の振り分け", () => {
  const hard = `${DIFFICULTY_COOKIE_NAME}=hard`;

  it("「詳しく」の人の議案ページだけを、詳しいページへ振り分ける", async () => {
    expect(await sentTo("/bills/abc", hard)).toBe("/bills/abc/detail");
    expect(await sentTo("/bills/abc")).toBeNull();
    expect(await sentTo("/search", hard)).toBeNull();
  });

  it("住所の difficulty は、知っている値のときだけ cookie より優先する", async () => {
    expect(await sentTo("/bills/abc?difficulty=hard")).toBe(
      "/bills/abc/detail"
    );
    expect(await sentTo("/bills/abc?difficulty=normal", hard)).toBeNull();
    expect(await sentTo("/bills/abc?difficulty=foo", hard)).toBe(
      "/bills/abc/detail"
    );
    expect(await sentTo("/bills/abc?difficulty=", hard)).toBe(
      "/bills/abc/detail"
    );
  });

  it("切ってある機能のページは、案内のページにする", async () => {
    expect(await sentTo("/bills/abc/interview")).toBe("/unavailable");
    expect(await sentTo("/bills/abc/opinions", hard)).toBe("/unavailable");
    expect(await sentTo("/report/x")).toBe("/unavailable");
  });
});

describe("proxy を動かす条件", () => {
  it("「詳しく」の cookie の名前が、実際の名前と同じ", () => {
    const cookies = config.matcher.flatMap((m) =>
      typeof m === "string" ? [] : m.has.filter((h) => h.type === "cookie")
    );
    expect(cookies).toEqual([
      { type: "cookie", key: DIFFICULTY_COOKIE_NAME, value: "hard" },
    ]);
  });

  it("AI の機能を使うなら、全部のページで動かす形に戻す（ログインの更新が要る）", () => {
    const { aiChat, aiInterview } = siteConfig.features;
    expect([aiChat, aiInterview]).toEqual([false, false]);
  });
});

describe("isValidDifficultyLevel", () => {
  it("should return true for 'normal'", () => {
    expect(isValidDifficultyLevel("normal")).toBe(true);
  });

  it("should return true for 'hard'", () => {
    expect(isValidDifficultyLevel("hard")).toBe(true);
  });

  it("should return false for invalid value", () => {
    expect(isValidDifficultyLevel("easy")).toBe(false);
  });

  it("should return false for empty string", () => {
    expect(isValidDifficultyLevel("")).toBe(false);
  });

  it("should return false for null", () => {
    expect(isValidDifficultyLevel(null)).toBe(false);
  });
});

describe("isHtmlAcceptHeader", () => {
  it("should return true for text/html", () => {
    expect(isHtmlAcceptHeader("text/html")).toBe(true);
  });

  it("should return true for accept header with text/html among others", () => {
    expect(
      isHtmlAcceptHeader(
        "text/html,application/xhtml+xml,application/xml;q=0.9"
      )
    ).toBe(true);
  });

  it("should return false for application/json", () => {
    expect(isHtmlAcceptHeader("application/json")).toBe(false);
  });

  it("should return false for image/png", () => {
    expect(isHtmlAcceptHeader("image/png")).toBe(false);
  });

  it("should return false for empty string", () => {
    expect(isHtmlAcceptHeader("")).toBe(false);
  });
});
