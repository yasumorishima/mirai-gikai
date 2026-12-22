// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import {
  createBatchRubyFetch,
  groupByLength,
  readRubyRequest,
} from "./batch-ruby-fetch";

const API = "https://ruby.example/api/v1/ruby";
const init = (text: string) => ({
  method: "POST",
  body: JSON.stringify({ text, options: { format: "html" } }),
});
const textOf = async (response: Response) => (await response.json()).data.text;

/** 送られた文を控え、漢字の代わりに 〔〕 で囲んで返す偽の問い合わせ先 */
function fakeApi(reply = (text: string) => text.replaceAll("議", "〔議〕")) {
  const sent: string[] = [];
  const fetchFn = (async (_input, requestInit) => {
    const { text } = JSON.parse(String(requestInit?.body));
    sent.push(text);
    return new Response(JSON.stringify({ data: { text: reply(text) } }));
  }) as typeof fetch;
  return { sent, fetchFn };
}

describe("groupByLength", () => {
  it("順番を変えずに、目安の長さまでずつ分ける", () => {
    expect(groupByLength([3, 3, 5, 20, 1], (n) => n, 10)).toEqual([
      [3, 3],
      [5],
      [20],
      [1],
    ]);
    expect(groupByLength([], (n: number) => n, 10)).toEqual([]);
  });
});

describe("readRubyRequest", () => {
  it("ふりがなの問い合わせだけを読む", () => {
    expect(readRubyRequest(API, init("議案"))?.text).toBe("議案");
    expect(readRubyRequest("/api/contact", init("議案"))).toBeNull();
    expect(readRubyRequest(API, undefined)).toBeNull();
    expect(readRubyRequest(API, { method: "POST", body: "{" })).toBeNull();
  });
});

describe("createBatchRubyFetch", () => {
  it("同じときに出た問い合わせを 1 回で送り、それぞれに返す", async () => {
    const { sent, fetchFn } = fakeApi();
    const batched = createBatchRubyFetch(fetchFn);
    const responses = await Promise.all(
      ["<b>議</b>案", "市長", "会議"].map((t) => batched(API, init(t)))
    );
    expect(sent).toHaveLength(1);
    expect(await Promise.all(responses.map(textOf))).toEqual([
      "<b>〔議〕</b>案",
      "市長",
      "会〔議〕",
    ]);
  });

  it("長い文は組を分けて送る", async () => {
    const { sent, fetchFn } = fakeApi();
    const batched = createBatchRubyFetch(fetchFn);
    const long = "議".repeat(9000);
    await Promise.all([batched(API, init(long)), batched(API, init(long))]);
    expect(sent).toEqual([long, long]);
  });

  it("返事の数が合わないときは、1 件ずつ送り直す", async () => {
    const { sent, fetchFn } = fakeApi((text) => text.replace(/<hr[^>]*>/, ""));
    const batched = createBatchRubyFetch(fetchFn);
    const responses = await Promise.all(
      ["議案", "市長"].map((t) => batched(API, init(t)))
    );
    expect(sent.slice(1)).toEqual(["議案", "市長"]);
    expect(await Promise.all(responses.map(textOf))).toEqual(["議案", "市長"]);
  });

  it("問い合わせ先が落ちているときは、失敗をそのまま伝える", async () => {
    const batched = createBatchRubyFetch(async () => {
      throw new TypeError("Failed to fetch");
    });
    const results = await Promise.allSettled(
      ["議案", "市長"].map((t) => batched(API, init(t)))
    );
    expect(results.map((r) => r.status)).toEqual(["rejected", "rejected"]);
  });

  it("付け終わった文は、問い合わせずにそのまま返す", async () => {
    const { sent, fetchFn } = fakeApi();
    const batched = createBatchRubyFetch(
      fetchFn,
      (html) => html === "済み議案"
    );
    expect(await textOf(await batched(API, init("済み議案")))).toBe("済み議案");
    expect(sent).toEqual([]);
  });

  it("ほかの通信はすぐそのまま通す", async () => {
    const { sent, fetchFn } = fakeApi();
    await createBatchRubyFetch(fetchFn)("/api/contact", init("議案"));
    expect(sent).toEqual(["議案"]);
  });
});
