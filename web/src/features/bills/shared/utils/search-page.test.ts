import { describe, expect, it } from "vitest";
import { parseSearchPage, searchPageRange } from "./search-page";

describe("parseSearchPage", () => {
  it("1〜99 の数を読む", () => {
    expect(parseSearchPage("1")).toBe(1);
    expect(parseSearchPage("2")).toBe(2);
    expect(parseSearchPage("99")).toBe(99);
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
    "100",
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

  it("ちょうど 50 件なら 1 ページだけ", () => {
    expect(searchPageRange(50, 1)).toEqual({
      page: 1,
      lastPage: 1,
      from: 1,
      to: 50,
    });
  });

  it("51 件目からは 2 ページ目", () => {
    expect(searchPageRange(90, 1)).toMatchObject({ from: 1, to: 50 });
    expect(searchPageRange(90, 2)).toEqual({
      page: 2,
      lastPage: 2,
      from: 51,
      to: 90,
    });
  });

  it("100 件と 101 件の境目", () => {
    expect(searchPageRange(100, 2)).toMatchObject({
      lastPage: 2,
      from: 51,
      to: 100,
    });
    expect(searchPageRange(101, 3)).toEqual({
      page: 3,
      lastPage: 3,
      from: 101,
      to: 101,
    });
  });

  it("最後のページを超えたら最後のページを出す", () => {
    expect(searchPageRange(90, 9).page).toBe(2);
    expect(searchPageRange(0, 9).page).toBe(1);
  });
});
