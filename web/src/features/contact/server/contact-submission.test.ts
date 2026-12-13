import { describe, expect, it } from "vitest";
import {
  buildContactIssue,
  parseContactSubmission,
} from "./contact-submission";

const valid = {
  category: "個人情報の確認・訂正・削除",
  subject: "掲載内容の削除",
  detail: "削除をお願いします",
  replyEmail: "",
  consent: false,
  hp_x7q: "",
};

describe("parseContactSubmission", () => {
  it("正しい送信を受け付け、前後の空白を落とす", () => {
    const r = parseContactSubmission({
      ...valid,
      subject: "  件名  ",
      detail: "\n内容\n",
    });
    expect(r).toEqual({
      ok: true,
      value: {
        category: valid.category,
        subject: "件名",
        detail: "内容",
        replyEmail: "",
      },
    });
  });

  it("隠し欄が埋まっていたら spam として扱う", () => {
    expect(parseContactSubmission({ ...valid, hp_x7q: "http://x" })).toEqual({
      ok: true,
      spam: true,
    });
  });

  it.each([
    ["null", null],
    ["配列", []],
    ["文字列", "abc"],
  ])("%s は形式エラー", (_label, data) => {
    expect(parseContactSubmission(data).ok).toBe(false);
  });

  it("一覧にない種類は受け付けない", () => {
    expect(parseContactSubmission({ ...valid, category: "勧誘" }).ok).toBe(
      false
    );
  });

  it("件名・内容が空白だけなら受け付けない", () => {
    expect(parseContactSubmission({ ...valid, subject: "   " }).ok).toBe(false);
    expect(parseContactSubmission({ ...valid, detail: "\n" }).ok).toBe(false);
  });

  it("文字数の上限を超えたら受け付けない", () => {
    expect(
      parseContactSubmission({ ...valid, subject: "あ".repeat(201) }).ok
    ).toBe(false);
    expect(
      parseContactSubmission({ ...valid, detail: "あ".repeat(5001) }).ok
    ).toBe(false);
    expect(
      parseContactSubmission({ ...valid, detail: "あ".repeat(5000) }).ok
    ).toBe(true);
  });

  it("文字列以外の値は受け付けない", () => {
    expect(parseContactSubmission({ ...valid, subject: 1 }).ok).toBe(false);
    expect(parseContactSubmission({ ...valid, replyEmail: {} }).ok).toBe(false);
  });

  it("メールアドレスがあれば形式と同意を確かめる", () => {
    expect(
      parseContactSubmission({ ...valid, replyEmail: "not-an-email" }).ok
    ).toBe(false);
    expect(
      parseContactSubmission({ ...valid, replyEmail: "a@example.jp" }).ok
    ).toBe(false);
    const r = parseContactSubmission({
      ...valid,
      replyEmail: " a@example.jp ",
      consent: true,
    });
    expect(r.ok && "value" in r && r.value.replyEmail).toBe("a@example.jp");
  });

  it("バッククォートを含むメールアドレスは受け付けない", () => {
    expect(
      parseContactSubmission({
        ...valid,
        replyEmail: "a`b@example.jp",
        consent: true,
      }).ok
    ).toBe(false);
  });

  it("以前の隠し欄の名前（website）は隠し欄として扱わない", () => {
    expect(parseContactSubmission({ ...valid, website: "x" })).toMatchObject({
      ok: true,
      value: { subject: "掲載内容の削除" },
    });
  });
});

describe("buildContactIssue", () => {
  const at = new Date("2026-12-13T12:00:00Z");

  it("タイトルに種類と 1 行にした件名を入れる", () => {
    const issue = buildContactIssue(
      {
        category: "その他",
        subject: "1行目\n2行目",
        detail: "本文",
        replyEmail: "",
      },
      at
    );
    expect(issue.title).toBe("[その他] 1行目 2行目");
    expect(issue.body).toContain("**返信先**: （なし）");
    expect(issue.body).toContain("**受付日時**: 2026-12-13 21:00:00 JST");
  });

  it("本文はコードブロックに入れ、@メンションが働かないようにする", () => {
    const issue = buildContactIssue(
      {
        category: "その他",
        subject: "件名",
        detail: "@someone #1 **太字**",
        replyEmail: "",
      },
      at
    );
    expect(issue.body).toContain("~~~text\n@someone #1 **太字**\n~~~");
  });

  it("本文に ~~~ があっても、より長いフェンスで閉じる", () => {
    const issue = buildContactIssue(
      {
        category: "その他",
        subject: "件名",
        detail: "a\n~~~~\nb",
        replyEmail: "",
      },
      at
    );
    expect(issue.body).toContain("~~~~~text\na\n~~~~\nb\n~~~~~");
  });
});
