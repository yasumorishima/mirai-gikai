import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const SRC = path.resolve(__dirname, "../..");
/** main の外（ふりがなを付けない所）か、使っていない画面 */
const SKIP =
  /components\/(header|layouts\/(?!legal-page))|features\/(interview|languages|chat)|app\/dev\//;

const files = fs
  .readdirSync(SRC, { recursive: true, encoding: "utf8" })
  .map((file) => file.split(path.sep).join("/"))
  .filter((file) => file.endsWith(".tsx") && !SKIP.test(file));

const withoutComments = (code: string) =>
  code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

/**
 * ふりがなは <li> や <p> の中身をまるごと書き換えるので、中の <Link> は効かなくなり、
 * 押すとページ全体の読み直しになる。
 */
describe("<li>・<p>・見出し・表のますの中の <Link>", () => {
  it('使わない（<div role="listitem"> か <div role="paragraph"> にする）', () => {
    const found = files.filter((file) => {
      const code = withoutComments(
        fs.readFileSync(path.join(SRC, file), "utf8")
      );
      return (
        code.match(/<(li|p|h[1-6]|td|th|span)(?=[\s>])[\s\S]*?<\/\1>/g) ?? []
      ).some((li) => /<Link[\s>]/.test(li));
    });
    expect(found).toEqual([]);
  });
});
