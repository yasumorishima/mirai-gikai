import { describe, expect, it } from "vitest";
import { CONTACT_LIMITS } from "../contact-categories";
import { contactInitialForBill } from "./bill-contact";

describe("contactInitialForBill", () => {
  it("題名・会期・番号を件名に入れ、種類を議案の誤りにする", () => {
    expect(
      contactInitialForBill({
        title: "保育所の条例",
        billNumber: "市第1号議案",
        sessionName: "令和8年第4回定例会",
      })
    ).toEqual({
      category: "議案の内容の誤り",
      subject: "「保育所の条例」（令和8年第4回定例会 市第1号議案）について",
    });
  });

  it("会期や番号が分からなければ題名だけ", () => {
    expect(
      contactInitialForBill({
        title: "条例",
        billNumber: null,
        sessionName: null,
      }).subject
    ).toBe("「条例」について");
  });

  it("長い題名は切って、件名の上限に収める", () => {
    const { subject } = contactInitialForBill({
      title: "あ".repeat(300),
      billNumber: "市第1号議案",
      sessionName: null,
    });
    expect(subject).toHaveLength(CONTACT_LIMITS.subject);
    expect(subject.endsWith("…」（市第1号議案）について")).toBe(true);
  });
});
