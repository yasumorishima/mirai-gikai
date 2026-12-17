/**
 * 横浜市の区（data/yokohama/wards.json・市の並びの順）。要約の先頭の wards: に書ける名前と、
 * サイトの「区で探す」のボタンの元。
 */
import { readFileSync } from "node:fs";

/** wards.json の中身を確かめる（18 区・重複なし・名前は「〜区」） */
export function parseWards(json: unknown, where: string): string[] {
  if (!Array.isArray(json) || json.length === 0) {
    throw new Error(`区の一覧が空か、配列ではありません: ${where}`);
  }
  const seen = new Set<string>();
  for (const w of json) {
    if (
      typeof w !== "string" ||
      !/^\S+区$/.test(w) ||
      w !== w.normalize("NFC") ||
      /[,、]/.test(w)
    ) {
      throw new Error(`区の名前の形が違います: ${String(w)}（${where}）`);
    }
    if (seen.has(w)) throw new Error(`区の名前が重複しています: ${w}`);
    seen.add(w);
  }
  return json as string[];
}

const wardsFile = new URL("../../../data/yokohama/wards.json", import.meta.url);

/** 市の並びの順 */
export const WARDS: readonly string[] = parseWards(
  JSON.parse(readFileSync(wardsFile, "utf8")),
  "data/yokohama/wards.json"
);

/**
 * モデルが選んだ区を、一覧にあるものだけ・重複なし・市の並びの順にそろえる。
 * すべての区にかかるもの（市の全体）は付けない（区で絞る役に立たないため）。
 */
export function pickWards(raw: readonly string[]): {
  picked: string[];
  dropped: string[];
} {
  const names = raw.map((w) => w.trim().normalize("NFC")).filter(Boolean);
  const dropped = [...new Set(names.filter((w) => !WARDS.includes(w)))];
  const chosen = new Set(names.filter((w) => WARDS.includes(w)));
  const picked =
    chosen.size === WARDS.length ? [] : WARDS.filter((w) => chosen.has(w));
  return { picked, dropped };
}
