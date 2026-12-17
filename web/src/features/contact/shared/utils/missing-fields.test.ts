import { describe, expect, it } from "vitest";
import { missingContactFields } from "./missing-fields";

const filled = {
  category: "その他",
  subject: "件名",
  detail: "内容",
  replyEmail: "",
  consent: false,
};

describe("missingContactFields", () => {
  it("全部入っていれば何も返さない", () => {
    expect(missingContactFields(filled)).toEqual([]);
  });

  it("足りない欄を画面の上から順に返す", () => {
    expect(
      missingContactFields({
        ...filled,
        category: "",
        detail: "",
      }).map((f) => f.id)
    ).toEqual(["contact-category", "contact-detail"]);
  });

  it("空白だけの件名・内容は入っていないとみなす", () => {
    expect(
      missingContactFields({ ...filled, subject: "  ", detail: "\n" }).map(
        (f) => f.label
      )
    ).toEqual(["件名", "内容"]);
  });

  it("メールアドレスを入れたときだけ同意が要る", () => {
    expect(
      missingContactFields({ ...filled, replyEmail: "a@example.com" })
    ).toEqual([
      { id: "contact-consent", label: "メールアドレスの利用への同意" },
    ]);
    expect(
      missingContactFields({
        ...filled,
        replyEmail: "a@example.com",
        consent: true,
      })
    ).toEqual([]);
  });
});
