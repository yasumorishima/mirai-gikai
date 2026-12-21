// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import {
  neighborHasRuby,
  planOverhang,
  type RubyMeasure,
  rubyBaseText,
  tightenRuby,
} from "./tighten-ruby";

/** 字は 1 字 16px、ふりがなは 1 字 8px として測る */
const measure: RubyMeasure = {
  base: (r) => rubyBaseText(r).length * 16,
  annotation: (r) => (r.querySelector("rt")?.textContent ?? "").length * 8,
  annotationFontSize: () => 8,
};

const ruby = (base: string, rt: string) =>
  `<ruby aria-label="${rt}">${base}<rt>${rt}</rt></ruby>`;

function render(html: string) {
  const root = document.createElement("p");
  root.innerHTML = html;
  document.body.append(root);
  return root;
}

describe("planOverhang", () => {
  it("余りを、はみ出せる側に半分ずつ分ける", () => {
    expect(planOverhang(8, 16, true, true)).toEqual({
      start: 0.25,
      end: 0.25,
    });
  });

  it("片側しか出せないときは、その側に全部", () => {
    expect(planOverhang(8, 16, false, true)).toEqual({ start: 0, end: 0.5 });
  });

  it("余りが無い・出せる側が無いときは詰めない", () => {
    expect(planOverhang(0.5, 16, true, true)).toEqual({ start: 0, end: 0 });
    expect(planOverhang(8, 16, false, false)).toEqual({ start: 0, end: 0 });
  });
});

describe("tightenRuby", () => {
  it("ふりがなが長い語は、隣の語とまとめる（閉会・中 → 閉会中）", () => {
    const root = render(
      `${ruby("市会", "しかい")}の${ruby("閉会", "へいかい")}${ruby("中", "ちゅう")}`
    );
    tightenRuby(root, measure);
    const rubies = root.querySelectorAll("ruby");
    expect(rubies).toHaveLength(2);
    expect(rubyBaseText(rubies[1] as HTMLElement)).toBe("閉会中");
    expect(rubies[1].querySelector("rt")?.textContent).toBe("へいかいちゅう");
    expect(rubies[1].getAttribute("aria-label")).toBe("へいかいちゅう");
    // まとめた語は行の途中で割らない
    expect((rubies[1] as HTMLElement).style.whiteSpace).toBe("nowrap");
  });

  it("まとめても余るぶんは、ふりがなの無い隣の字の上にはみ出させる", () => {
    const root = render(`の${ruby("閉会", "へいかい")}${ruby("中", "ちゅう")}`);
    tightenRuby(root, measure);
    const rt = root.querySelector("rt") as HTMLElement;
    // 字 48px・ふりがな 56px → 余り 8px。右は段落の端なので左右に 4px ずつ。
    // em はふりがなの字（8px）が基準
    expect(rt.style.marginInlineStart).toBe("-0.5em");
    expect(rt.style.marginInlineEnd).toBe("-0.5em");
  });

  it("ふりがなが字に収まる語はまとめない", () => {
    const root = render(`${ruby("市会", "しかい")}${ruby("議員", "ぎいん")}`);
    tightenRuby(root, measure);
    expect(root.querySelectorAll("ruby")).toHaveLength(2);
  });

  it("まとめた語が長くなりすぎるときはまとめない", () => {
    const root = render(
      `${ruby("予算特別委員", "よさんとくべついいん")}${ruby("中", "ちゅう")}`
    );
    tightenRuby(root, measure);
    expect(root.querySelectorAll("ruby")).toHaveLength(2);
  });

  it("隣がふりがなのある字の側には、はみ出させない", () => {
    const root = render(`${ruby("南", "みなみ")}<wbr>${ruby("区", "く")}`);
    tightenRuby(root, measure);
    const rt = root.querySelector("rt") as HTMLElement;
    // 「南」の右は <wbr> を挟んで「区」（まとめない・はみ出させない）
    expect(root.querySelectorAll("ruby")).toHaveLength(2);
    expect(rt.style.marginInlineStart).toBe("-1em");
    expect(rt.style.marginInlineEnd).toBe("");
  });

  it("二度呼んでも同じになる", () => {
    const root = render(`の${ruby("閉会", "へいかい")}${ruby("中", "ちゅう")}`);
    tightenRuby(root, measure);
    const once = root.innerHTML;
    tightenRuby(root, measure);
    expect(root.innerHTML).toBe(once);
  });
});

describe("neighborHasRuby", () => {
  it("<span> の端の語は、外側の隣を見る", () => {
    const root = render(
      `<span>${ruby("子育て", "こそだ")}</span><span>${ruby("教育", "きょういく")}</span>`
    );
    const [first, second] = root.querySelectorAll("ruby");
    expect(neighborHasRuby(second as HTMLElement, "prev")).toBe(true);
    expect(neighborHasRuby(first as HTMLElement, "prev")).toBe(false);
  });

  it("隣の要素の端の <wbr> は飛ばして見る", () => {
    const root = render(
      `<span>${ruby("子育て", "こそだ")}<wbr></span>${ruby("教育", "きょういく")}`
    );
    const second = root.querySelectorAll("ruby")[1] as HTMLElement;
    expect(neighborHasRuby(second, "prev")).toBe(true);
  });

  it("段落の外は見ない", () => {
    const root = render(ruby("教育", "きょういく"));
    expect(
      neighborHasRuby(root.querySelector("ruby") as HTMLElement, "next")
    ).toBe(false);
  });
});
