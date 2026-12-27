import type { Element, Root } from "hast";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { describe, expect, it } from "vitest";
import {
  isComparable,
  readAmount,
  rehypeAmountBars,
  toYen,
} from "./rehype-amount-bars";

async function barsOf(markdown: string) {
  const processor = unified()
    .use(remarkParse)
    .use(remarkRehype)
    .use(rehypeAmountBars);
  const tree = (await processor.run(processor.parse(markdown))) as Root;
  const bars: { width: string; less: boolean; parent: string }[] = [];
  const notes: string[] = [];
  const visit = (node: Root | Element) => {
    for (const child of node.children) {
      if (child.type !== "element") continue;
      const names = (child.properties.className as string[]) ?? [];
      if (names.includes("amount-bar")) {
        bars.push({
          width: String(child.properties.style),
          less: names.includes("amount-bar-less"),
          parent: node.type === "element" ? node.tagName : "root",
        });
      }
      if (names.includes("amount-note") && child.children[0].type === "text") {
        notes.push(child.children[0].value);
      }
      visit(child);
    }
  };
  visit(tree);
  return { bars, notes };
}

describe("toYen", () => {
  it.each([
    ["1兆9,844億", 1_984_400_000_000],
    ["3億2,857万", 328_570_000],
    ["128億9,350万1,462", 12_893_501_462],
    ["36,761,382,763", 36_761_382_763],
    ["0", 0],
  ])("%s", (text, yen) => {
    expect(toYen(text)).toBe(yen);
  });
});

describe("readAmount", () => {
  it("名前の後の（ ）をとばして額を読む", () => {
    expect(
      readAmount("公債費（借金の返済など）：18億9,851万円（予算は20億円）")
    ).toEqual({
      name: "公債費（借金の返済など）",
      yen: 1_898_510_000,
      isDecrease: false,
      rest: "（予算は20億円）",
    });
  });
  it.each([
    "繰入金：約6億円減",
    "総務費：約6億円減らす（7億円から1億円に）",
  ])("減った分だと分かる：%s", (line) => {
    expect(readAmount(line)?.isDecrease).toBe(true);
  });
  it.each([
    "これから：300万円を超えるときに議決が必要",
    "資本金：5億円 → 6億円",
    "契約：約5億円から約6億円に",
    "資本合計：約2億円のマイナス",
    "予備費：支出した額が0円で、予算の500万円が残りました",
    "期限：令和8年4月1日",
    "市債（100万円）",
    "予算は約5億円でした。残り：1億円",
  ])("額が 1 つに決まらないときは読まない：%s", (line) => {
    expect(readAmount(line)).toBeNull();
  });
});

describe("isComparable", () => {
  it.each([
    [["変更前：5億円", "変更後：6億円"]],
    [["今までの金額：5億円", "増える額：1億円"]],
    [["追加する額：15億円", "追加したあとの予算の合計：2兆円"]],
    [["今の契約金額：125億円", "変えた後の契約金額：132億円"]],
    [["市債の上限：1,304億円", "一時借入金の上限：1,900億円"]],
    [["残り：13億円", "残りのうち、基金に回す額：9億円"]],
    [["積立金に積み立てる：23億円", "積立金から戻す：20億円"]],
    [["下水道：210億円と、これとは別に17億円", "水道：39億円"]],
  ])("長さで比べると読み違える：%s", (lines) => {
    expect(isComparable(lines.flatMap((l) => readAmount(l) ?? []))).toBe(false);
  });
  it("費目の並びは比べてよい", () => {
    const rows = ["教育費：5億円", "消防費：1億円"];
    expect(isComparable(rows.flatMap((l) => readAmount(l) ?? []))).toBe(true);
  });
});

describe("rehypeAmountBars", () => {
  it("いちばん大きい額を 100% にして、行ごとに棒を付ける", async () => {
    const { bars, notes } = await barsOf(
      "- **教育費**：200億円\n- **消防費**（火事など）：50億円\n- 残りは次の年度に回します。"
    );
    expect(bars).toEqual([
      { width: "width:100.0%", less: false, parent: "li" },
      { width: "width:25.0%", less: false, parent: "li" },
    ]);
    expect(notes).toEqual([
      "棒の長さは、それぞれの一覧の中での、金額の大きさです。",
    ]);
  });
  it("減る分は別の棒にして、説明を添える", async () => {
    const { bars, notes } = await barsOf(
      "- **市税**：30億円増\n- **市債**：15億円減"
    );
    expect(bars.map((b) => b.less)).toEqual([false, true]);
    expect(notes[0]).toContain("減る分");
  });
  it("前の行が「減る費目」なら、書いていなくても全部を減る分にする", async () => {
    const { bars } = await barsOf(
      "増える費目（歳出）\n\n- **a**：2円\n- **b**：1円\n\n減る費目（歳出）\n\n- **c**：2円\n- **d**：1円"
    );
    expect(bars.map((b) => b.less)).toEqual([false, false, true, true]);
  });
  it("同じ説明は 1 回だけ出し、減る分の説明は初めて要る所に出す", async () => {
    const plain = "- **a**：2円\n- **b**：1円";
    const less = "- **a**：2円減\n- **b**：1円減";
    const { notes } = await barsOf(
      [plain, plain, less, less].join("\n\n文\n\n")
    );
    expect(notes).toEqual([
      "棒の長さは、それぞれの一覧の中での、金額の大きさです。",
      "枠だけの棒は、減る分です。",
    ]);
  });
  it("0 円には付けず、とても小さい額にも見える長さを残す", async () => {
    const { bars } = await barsOf(
      "- **市税**：900億円\n- **寄附金**：1,000円\n- **予備費**：0円"
    );
    expect(bars.map((b) => b.width)).toEqual(["width:100.0%", "width:1.0%"]);
  });
  it("金額が 1 つだけの一覧や、金額でない一覧には付けない", async () => {
    const { bars, notes } = await barsOf(
      "- **契約の金額**：5億円\n- **期限**：令和9年3月31日\n\n文\n\n1. **a**：1円"
    );
    expect(bars).toEqual([]);
    expect(notes).toEqual([]);
  });
  it("名前が太字でなくても付け、単価や平均には付けない", async () => {
    const { bars } = await barsOf(
      "- 市税：10円\n- 市債：5円\n- 1件あたりの平均：1円"
    );
    expect(bars.map((b) => b.width)).toEqual(["width:100.0%", "width:50.0%"]);
    expect((await barsOf("- 合計：10円\n- 1台の値段：1円")).bars).toEqual([]);
  });
  it("マイナスや赤字が混じる一覧には付けない", async () => {
    for (const minus of ["△5円", "5円の赤字"]) {
      const { bars } = await barsOf(
        `- 業務：10円\n- 投資：${minus}\n- 増減：5円`
      );
      expect(bars).toEqual([]);
    }
  });
  it("「合わせて」の付いた額も読む", () => {
    expect(readAmount("国から：合わせて約15億839万円")?.yen).toBe(
      1_508_390_000
    );
  });
  it.each([
    "使うお金（歳出）で減るもの",
    "入るお金（歳入）を減らす分",
  ])("前の行で、全部が減る分だと分かる：%s", async (lead) => {
    const { bars } = await barsOf(`${lead}\n\n- a：2円\n- b：1円`);
    expect(bars.map((b) => b.less)).toEqual([true, true]);
  });
  it("行の間が空いた一覧でも付ける", async () => {
    const { bars } = await barsOf("- **a**：10円\n\n- **b**：5円");
    expect(bars.map((b) => b.width)).toEqual(["width:100.0%", "width:50.0%"]);
  });
});
