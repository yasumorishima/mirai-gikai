// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import {
  SAVED_RUBY_ATTR,
  SAVED_RUBY_INIT_SCRIPT,
  setRubyEnabledToStorage,
} from "./storage";

const marked = () => {
  new Function(SAVED_RUBY_INIT_SCRIPT)();
  return document.documentElement.hasAttribute(SAVED_RUBY_ATTR);
};

describe("SAVED_RUBY_INIT_SCRIPT", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute(SAVED_RUBY_ATTR);
  });

  it("ふりがなを付ける人にだけ印を付ける", () => {
    expect(marked()).toBe(false);
    setRubyEnabledToStorage(false);
    expect(marked()).toBe(false);
    setRubyEnabledToStorage(true);
    expect(marked()).toBe(true);
  });
});
