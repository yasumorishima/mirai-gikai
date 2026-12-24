import { describe, expect, it } from "vitest";
import { parseSearchPage, searchPageRange } from "./search-page";

describe("parseSearchPage", () => {
  it("1〜999 の数を読む", () => {
    expect(parseSearchPage("1")).toBe(1);
    expect(parseSearchPage("2")).toBe(2);
    expect(parseSearchPage("999")).toBe(999);
  });

  it.each([
    undefined,
    null,
    "",
    "0",
    "-1",
    "02",
    "1.5",
    "2a",
    "1000",
    "２",
  ])("読めない値（%s）は 1 ページ目にする", (raw) => {
    expect(parseSearchPage(raw)).toBe(1);
  });
});

describe("searchPageRange", () => {
  it("0 件", () => {
    expect(searchPageRange(0, 1)).toEqual({
      page: 1,
      lastPage: 1,
      from: 0,
      to: 0,
    });
  });

  it("ちょうど 20 件なら 1 ページだけ", () => {
    expect(searchPageRange(20, 1)).toEqual({
      page: 1,
      lastPage: 1,
      from: 1,
      to: 20,
    });
  });

  it("21 件目からは 2 ページ目", () => {
    expect(searchPageRange(36, 1)).toMatchObject({ from: 1, to: 20 });
    expect(searchPageRange(36, 2)).toEqual({
      page: 2,
      lastPage: 2,
      from: 21,
      to: 36,
    });
  });

  it("40 件と 41 件の境目", () => {
    expect(searchPageRange(40, 2)).toMatchObject({
      lastPage: 2,
      from: 21,
      to: 40,
    });
    expect(searchPageRange(41, 3)).toEqual({
      page: 3,
      lastPage: 3,
      from: 41,
      to: 41,
    });
  });

  it("最後のページを超えたら最後のページを出す", () => {
    expect(searchPageRange(36, 9).page).toBe(2);
    expect(searchPageRange(0, 9).page).toBe(1);
  });
});
