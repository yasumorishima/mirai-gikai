// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  EARLY_PRESS_ATTR,
  EARLY_PRESS_SCRIPT,
  replayEarlyPresses,
} from "./early-press";

const take = () => window.__takeEarlyPresses?.() ?? [];
const get = <T extends HTMLElement>(id: string) =>
  document.getElementById(id) as T;

describe("届く前に押したボタン", () => {
  beforeEach(() => {
    window.__takeEarlyPresses?.();
    document.body.innerHTML = `
      <button id="menu" type="button"><span id="icon">メニュー</span></button>
      <button id="big" type="button">大きく</button>
      <a id="link" href="#x">行き先</a>
      <select id="ward"><option value=""></option><option value="西区">西区</option></select>
      <form id="contact" data-needs-script><button id="send" type="submit">送信する</button></form>
      <input id="text"><form id="search"><button id="find" type="submit">探す</button></form>`;
    new Function(EARLY_PRESS_SCRIPT)();
  });

  it("押した順に 1 回ずつ押し直し、印を外す", () => {
    get("icon").click();
    get("big").click();
    get("menu").click();
    expect(get("menu").hasAttribute(EARLY_PRESS_ATTR)).toBe(true);

    const order: string[] = [];
    const presses = take();
    for (const id of ["menu", "big"]) {
      get(id).addEventListener("click", () => order.push(id));
    }
    replayEarlyPresses(presses);
    expect(order).toEqual(["big", "menu"]);
    expect(get("menu").hasAttribute(EARLY_PRESS_ATTR)).toBe(false);
  });

  it("リンクと、スクリプト無しで送れる form は覚えない", () => {
    get("search").addEventListener("submit", (e) => e.preventDefault());
    get("link").click();
    get("find").click();
    expect(take()).toEqual([]);
  });

  it("スクリプトが要る form は送るのを止め、あとで送る", () => {
    const submit = vi.fn((e: Event) => e.preventDefault());
    get("contact").addEventListener("submit", submit);
    get("send").click();
    expect(submit).not.toHaveBeenCalled();
    replayEarlyPresses(take());
    expect(submit).toHaveBeenCalledTimes(1);
  });

  it("選ぶ欄は、選んだ値に戻して知らせる", () => {
    const ward = get<HTMLSelectElement>("ward");
    ward.value = "西区";
    ward.dispatchEvent(new Event("change", { bubbles: true }));
    ward.value = "";
    const values: string[] = [];
    ward.addEventListener("change", () => values.push(ward.value));
    replayEarlyPresses(take());
    expect(values).toEqual(["西区"]);
  });

  it("押した出来事の中で動き始めたら、React が受け取るので押し直さない", () => {
    let presses: unknown[] | undefined;
    document.addEventListener(
      "click",
      () => {
        presses = take();
      },
      { capture: true, once: true }
    );
    get("big").click();
    expect(presses).toEqual([]);
    expect(get("big").hasAttribute(EARLY_PRESS_ATTR)).toBe(false);
  });

  it("動き始めたあとは覚えない・消えたボタンは押さない", () => {
    get("menu").click();
    const clicked = vi.fn();
    get("menu").addEventListener("click", clicked);
    get("menu").remove();
    replayEarlyPresses(take());
    get("big").click();
    expect(clicked).not.toHaveBeenCalled();
    expect(take()).toEqual([]);
  });

  it("押したあとに入力欄へ移ったら取り消す（取り出したあと、押し直すまでも）", () => {
    const clicked = vi.fn();
    get("menu").addEventListener("click", clicked);
    get("menu").click();
    get("text").focus();
    expect(get("menu").hasAttribute(EARLY_PRESS_ATTR)).toBe(false);
    expect(take()).toEqual([]);

    document.body.append(get("menu"));
    new Function(EARLY_PRESS_SCRIPT)();
    get("text").blur();
    get("menu").click();
    const presses = take();
    clicked.mockClear();
    get("text").focus();
    replayEarlyPresses(presses);
    expect(clicked).not.toHaveBeenCalled();
  });
});
