/**
 * Rubyful の読みちがいを直す（返事の辞書はこちらで変えられないため）。
 *
 * - 「4月」が「4つき」になる → 数字のすぐ後の「月」は「がつ」。
 *   ただし「1月につき」「3月以内」など、期間や料金の「ひと月・み月」はそのままにする
 * - 「占用料」が「うらないようりょう」になる → 「せんようりょう」
 * - 「人が」が「じんが」、「道を」が「どうを」になる → 1 字だけで立つ漢字は「ひと」「みち」
 * - 「繰越明許費」が「〜めいもとひ」になる → 「めいきょ」
 * - 「児童相談所」は「じどうそうだんじょ」にそろえる
 * - 五十音の「あ行」が「あくだり」「かゆき」になる → 「ぎょう」
 */

/** 後ろにこれが続く「◯月」は、暦の月ではなく期間 */
const PERIOD_AFTER = /^(?:につき|間|以内|以上|以下|未満|当たり|あたり|ごと|分)/;
/** 料金の単位の後の「1月」も期間（1平方メートル1月、1台1月） */
const PERIOD_BEFORE =
  /(?:メートル|台|本|個|件|人|室|基|区画|ごとに|につき)[0-9０-９]+$/;

const isCalendarMonth = (before: string, after: string) =>
  /[0-9０-９]$/.test(before) &&
  !PERIOD_BEFORE.test(before) &&
  !PERIOD_AFTER.test(after);

/** 前後に漢字も数字も無く、1 字だけで立つときの読み（字: [まちがった読み, 正しい読み]） */
const ALONE_READINGS: Record<string, readonly [string, string]> = {
  人: ["じん", "ひと"],
  国: ["こく", "くに"],
  道: ["どう", "みち"],
  物: ["ぶつ", "もの"],
  船: ["せん", "ふね"],
  次: ["じ", "つぎ"],
  力: ["りょく", "ちから"],
  店: ["てん", "みせ"],
  水: ["すい", "みず"],
  港: ["こう", "みなと"],
  形: ["がた", "かたち"],
  川: ["がわ", "かわ"],
};
const JOINED_BEFORE = /[\p{Script=Han}\p{Nd}\p{Script=Katakana}ー]$/u;
const JOINED_AFTER = /^[\p{Script=Han}\p{Nd}\p{Script=Katakana}]/u;

/** 読みを直した <ruby> の中身。直す所が無ければ null */
export function fixedReading(
  base: string,
  reading: string,
  textBefore: string,
  textAfter: string
): string | null {
  if (base.startsWith("月") && reading.startsWith("つき")) {
    return isCalendarMonth(textBefore, base.slice(1) + textAfter)
      ? `がつ${reading.slice(2)}`
      : null;
  }
  // 占い（うらない）はそのまま。「占用」と続くときだけ
  if (base.startsWith("占") && reading.startsWith("うらない")) {
    return /^占用/.test(base) ? `せん${reading.slice(4)}` : null;
  }
  if (base.includes("占用") && reading.includes("うらないよう")) {
    return reading.replace("うらないよう", "せんよう");
  }
  if (base === "許" && reading === "もと" && textBefore.endsWith("繰越明")) {
    return "きょ";
  }
  if (base === "所" && reading === "しょ" && textBefore.endsWith("児童相談")) {
    return "じょ";
  }
  if (base === "年" && reading === "ねん" && textAfter.startsWith("によって")) {
    return JOINED_BEFORE.test(textBefore) ? null : "とし";
  }
  if (
    base === "行" &&
    /(?:^|[^ぁ-ん])[あかさたなはまやらわ]$/.test(textBefore)
  ) {
    return textAfter === "" ? "ぎょう" : null;
  }
  const alone = ALONE_READINGS[base];
  if (
    alone?.[0] === reading &&
    !JOINED_BEFORE.test(textBefore) &&
    !JOINED_AFTER.test(textAfter) &&
    // 「ひな形」「ひし形」は「がた」のまま
    !(base === "形" && /(?:ひな|ひし|くし)$/.test(textBefore))
  ) {
    return alone[1];
  }
  return null;
}

/** 要素の字（ふりがなは除く） */
function plainText(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? "";
  if (!(node instanceof HTMLElement) || node.tagName === "RT") return "";
  return [...node.childNodes].map(plainText).join("");
}

/** すぐ隣に続く字（同じ親の中だけ。空の文字・コメント・<wbr> は飛ばす） */
function textBeside(ruby: Node, dir: "previousSibling" | "nextSibling") {
  let text = "";
  for (let n = ruby[dir]; n && text.length < 12; n = n[dir]) {
    text = dir === "nextSibling" ? text + plainText(n) : plainText(n) + text;
  }
  return text;
}

/** root の中の <ruby> の読み（<rt> と読み上げの名前）を直す。何度呼んでも同じ結果になる */
export function fixRubyReadings(root: ParentNode): void {
  for (const ruby of root.querySelectorAll<HTMLElement>("ruby")) {
    const rt = ruby.querySelector("rt");
    if (!rt) continue;
    const base = plainText(ruby);
    const after = textBeside(ruby, "nextSibling");
    // 「占」「用料」と分かれて返ることもあるので、後ろの <ruby> の字も合わせて見る
    const joined = base === "占" ? base + after : base;
    const reading = fixedReading(
      joined,
      rt.textContent ?? "",
      textBeside(ruby, "previousSibling").trimEnd(),
      after
    );
    if (reading === null) continue;
    rt.textContent = reading;
    ruby.setAttribute("aria-label", reading);
  }
}
