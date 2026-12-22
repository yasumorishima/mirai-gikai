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

  it("まとめた文だけ断られたときも、1 件ずつ送り直す", async () => {
    const { sent, fetchFn } = fakeApi();
    const batched = createBatchRubyFetch(async (input, requestInit) =>
      String(requestInit?.body).includes("data-ruby-cut")
        ? new Response("{}", { status: 500 })
        : fetchFn(input, requestInit)
    );
    const responses = await Promise.all(
      ["議案", "市長"].map((t) => batched(API, init(t)))
    );
    expect(sent).toEqual(["議案", "市長"]);
    expect(await Promise.all(responses.map(textOf))).toEqual([
      "〔議〕案",
      "市長",
    ]);
  });

  it.each([
    ["つながらない", () => Promise.reject(new TypeError("Failed to fetch"))],
    ["混んでいる", async () => new Response("{}", { status: 429 })],
    ["止まっている", async () => new Response("{}", { status: 503 })],
  ])("問い合わせ先が%sときは、送る数を増やさずに失敗を伝える", async (_name, reply) => {
    let count = 0;
    const batched = createBatchRubyFetch(() => {
      count++;
      return reply();
    });
    const results = await Promise.allSettled(
      ["議案", "市長"].map((t) => batched(API, init(t)))
    );
    expect(results.map((r) => r.status)).toEqual(["rejected", "rejected"]);
    expect(count).toBe(1);
  });

  it("組の返事が逆の順で届いても取り違えず、次の回もまとめて送る", async () => {
    const { sent, fetchFn } = fakeApi();
    const batched = createBatchRubyFetch(async (input, requestInit) => {
      const first = String(requestInit?.body).includes("一番");
      await new Promise((r) => setTimeout(r, first ? 30 : 0));
      return fetchFn(input, requestInit);
    });
    const texts = [`一番${"あ".repeat(9000)}`, `二番${"い".repeat(9000)}`];
    const responses = await Promise.all(
      texts.map((t) => batched(API, init(t)))
    );
    expect(await Promise.all(responses.map(textOf))).toEqual(texts);

    sent.length = 0;
    await Promise.all(["三番", "四番"].map((t) => batched(API, init(t))));
    expect(sent).toHaveLength(1);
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

  it("ほかの通信は、同じ引数ですぐそのまま通す", () => {
    const calls: unknown[][] = [];
    const batched = createBatchRubyFetch((...args) => {
      calls.push(args);
      return Promise.resolve(new Response());
    });
    const request = init("議案");
    void batched("/api/contact", request);
    expect(calls).toHaveLength(1);
    expect(calls[0][0]).toBe("/api/contact");
    expect(calls[0][1]).toBe(request);
  });
});
