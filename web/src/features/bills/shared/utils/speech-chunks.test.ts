import { describe, expect, it } from "vitest";
import { splitForSpeech } from "./speech-chunks";

describe("splitForSpeech", () => {
  it("行ごと・文ごとに分ける", () => {
    expect(
      splitForSpeech("何の報告か\n市が払います。議会に報告します。\n合計：39件")
    ).toEqual([
      "何の報告か",
      "市が払います。",
      "議会に報告します。",
      "合計：39件",
    ]);
  });

  it("空の行と、すぐ前と同じ行は読まない", () => {
    expect(splitForSpeech("題名\n\n  \n題名\n本文です。")).toEqual([
      "題名",
      "本文です。",
    ]);
  });

  it("離れた所にある同じ行は読む", () => {
    expect(splitForSpeech("あ\nい\nあ")).toEqual(["あ", "い", "あ"]);
  });

  it("行の中の空白をまとめる", () => {
    expect(splitForSpeech("  市の   車の事故 ")).toEqual(["市の 車の事故"]);
  });

  it("上限より長い文は読点で分ける", () => {
    const text = `${"あ".repeat(6)}、${"い".repeat(6)}、${"う".repeat(6)}。`;
    expect(splitForSpeech(text, 10)).toEqual([
      `${"あ".repeat(6)}、`,
      `${"い".repeat(6)}、`,
      `${"う".repeat(6)}。`,
    ]);
  });

  it("上限に収まる読点の区切りはつなげる", () => {
    expect(splitForSpeech("ああ、いい、ううううううううう。", 10)).toEqual([
      "ああ、いい、",
      "ううううううううう。",
    ]);
  });

  it("読点が無く長い文は上限の長さで切る", () => {
    const chunks = splitForSpeech("あ".repeat(25), 10);
    expect(chunks).toEqual(["あ".repeat(10), "あ".repeat(10), "あ".repeat(5)]);
  });

  it("サロゲートペアの字を途中で切らない", () => {
    const chunks = splitForSpeech("𠮷".repeat(3), 2);
    expect(chunks).toEqual(["𠮷𠮷", "𠮷"]);
  });

  it("数の中のカンマとコロンでは分けない", () => {
    expect(
      splitForSpeech("総額は約1,332万円、時刻は10:30,あとは略", 12)
    ).toEqual(["総額は約1,332万円、", "時刻は10:30,", "あとは略"]);
  });

  it("感嘆符・疑問符でも文を分ける", () => {
    expect(splitForSpeech("本当？はい！")).toEqual(["本当？", "はい！"]);
  });

  it("既定の上限は 60 字", () => {
    const chunks = splitForSpeech("あ".repeat(130));
    expect(chunks.map((c) => c.length)).toEqual([60, 60, 10]);
  });

  it("空の文なら何も返さない", () => {
    expect(splitForSpeech("")).toEqual([]);
    expect(splitForSpeech("\n\n")).toEqual([]);
  });
});
