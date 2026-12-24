// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { HashHistory } from "./hash-history";

const mark = { __NA: true };

/** ブラウザが # へ移ったときと同じ形（履歴の印が無い）にする */
function jump(name: string) {
  fireEvent.click(screen.getByText(name));
  window.history.pushState(null, "", "#part");
}

describe("HashHistory", () => {
  beforeEach(() => {
    window.history.replaceState(mark, "", "/bills/1?a=b");
    render(
      <>
        <HashHistory />
        <a href="#part">目次</a>
        <a href="/bills/2" onClick={(e) => e.preventDefault()}>
          次の議案
        </a>
        <form onSubmit={(e) => e.preventDefault()}>
          <button type="submit">探す</button>
        </form>
      </>
    );
  });

  it("# へ移っただけでは、印を付け直さない", () => {
    jump("目次");
    expect(window.history.state).toBeNull();
    expect(window.location.hash).toBe("#part");
  });

  it.each([
    "次の議案",
    "探す",
  ])("%s で離れる前に、印を付け直して # を外す", (name) => {
    jump("目次");
    fireEvent.click(screen.getByText(name));
    expect(window.history.state).toEqual(mark);
    expect(window.location.pathname + window.location.search).toBe(
      "/bills/1?a=b"
    );
    expect(window.location.hash).toBe("");
  });

  it("別のページの印は付けない", () => {
    jump("目次");
    window.history.pushState(null, "", "/bills/3#part");
    fireEvent.click(screen.getByText("次の議案"));
    expect(window.history.state).toBeNull();
  });
});
