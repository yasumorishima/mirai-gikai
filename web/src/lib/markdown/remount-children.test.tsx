import { Children, isValidElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { remountChildren } from "./remount-children";

const Keep = () => <button type="button">切り替え</button>;
const content = (
  <>
    <h2 key="h2-1">見出し</h2>
    {"\n"}
    <Keep key="Keep-1" />
    <p key="p-1">本文</p>
  </>
);
const keysOf = (el: ReactElement) =>
  Children.toArray((el.props as { children: React.ReactNode }).children)
    .filter(isValidElement)
    .map((c) => c.key);

describe("remountChildren", () => {
  it("印が変わると、残す部品のほかの key が全部変わる", () => {
    const a = keysOf(remountChildren(content, "normal", Keep));
    const b = keysOf(remountChildren(content, "hard", Keep));
    expect(a).toHaveLength(3);
    expect(a[0]).not.toBe(b[0]);
    expect(a[1]).toBe(b[1]);
    expect(a[2]).not.toBe(b[2]);
  });

  it("同じ印なら key は同じ（むだに作り直さない）", () => {
    expect(keysOf(remountChildren(content, "hard", Keep))).toEqual(
      keysOf(remountChildren(content, "hard", Keep))
    );
  });

  it("中身と並びは変わらない", () => {
    expect(renderToStaticMarkup(remountChildren(content, "hard", Keep))).toBe(
      renderToStaticMarkup(content)
    );
  });
});
