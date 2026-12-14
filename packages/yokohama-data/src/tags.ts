/**
 * 議案のテーマ（data/yokohama/tags.json）。サイトの「テーマ」の一覧と、要約に付けるテーマの元。
 * 名前を変えると id（uuidV5("tag:"+名前)）が変わり、付けたテーマが外れるので、変えるときは要約の側もそろえる。
 */
import { readFile } from "node:fs/promises";

export type Tag = {
  /** 要約の先頭の tags: に書く名前（絵文字なし） */
  name: string;
  /** サイトで名前のうしろに付ける絵文字 */
  emoji: string;
  description: string;
  /** テーマのボタンを並べる順（小さいほど先）。無ければトップのボタンに出さない */
  featuredPriority?: number;
};

/** 1 つの議案に付けられるテーマの数の上限 */
export const MAX_TAGS_PER_BILL = 2;

/** tags.json の中身を確かめる（名前の重複・空・区切りに使う文字を止める） */
export function parseTags(json: unknown, where: string): Tag[] {
  if (!Array.isArray(json) || json.length === 0) {
    throw new Error(`テーマの一覧が空か、配列ではありません: ${where}`);
  }
  const seen = new Set<string>();
  return json.map((t, i) => {
    const at = `${where} の ${i + 1} 番目`;
    if (typeof t !== "object" || t === null)
      throw new Error(`形が違います: ${at}`);
    const { name, emoji, description, featuredPriority } = t as Record<
      string,
      unknown
    >;
    if (typeof name !== "string" || !name.trim() || name !== name.trim()) {
      throw new Error(`name が空か、前後に空白があります: ${at}`);
    }
    // 要約の tags: は NFC にそろえて読むので、一覧の名前も NFC で書く（Mac の NFD のままだと合わない）
    if (name !== name.normalize("NFC")) {
      throw new Error(`name の文字の形が NFC ではありません: ${at}`);
    }
    // 要約の tags: は「、」「,」で区切るので、名前には使えない
    if (/[,、\n]/.test(name))
      throw new Error(`name に区切りの文字があります: ${at}`);
    if (typeof emoji !== "string" || !emoji.trim()) {
      throw new Error(`emoji が空です: ${at}`);
    }
    if (typeof description !== "string" || !description.trim()) {
      throw new Error(`description が空です: ${at}`);
    }
    if (
      featuredPriority !== undefined &&
      !(Number.isInteger(featuredPriority) && (featuredPriority as number) > 0)
    ) {
      throw new Error(`featuredPriority は正の整数です: ${at}`);
    }
    if (seen.has(name)) throw new Error(`name が重複しています: ${name}`);
    seen.add(name);
    return {
      name,
      emoji,
      description,
      ...(featuredPriority === undefined
        ? {}
        : { featuredPriority: featuredPriority as number }),
    };
  });
}

export async function readTags(file: string): Promise<Tag[]> {
  return parseTags(JSON.parse(await readFile(file, "utf8")), file);
}

/** サイトに出す名前（DB の tags.label）。例「福祉・医療🏥」 */
export function tagLabel(tag: Tag): string {
  return `${tag.name}${tag.emoji}`;
}

/**
 * モデルが選んだテーマを、一覧にあるものだけ・重複なし・上限までにそろえる。
 * 一覧に無い名前は捨てる（要約の形を壊さないため。捨てたものは呼び出し側で知らせる）。
 */
export function pickTags(
  chosen: readonly unknown[],
  tags: readonly Tag[]
): { picked: string[]; dropped: string[] } {
  const known = new Set(tags.map((t) => t.name));
  const picked: string[] = [];
  const dropped: string[] = [];
  for (const c of chosen) {
    const name = (typeof c === "string" ? c : String(c))
      .trim()
      .normalize("NFC");
    if (picked.includes(name) || dropped.includes(name)) continue;
    if (!known.has(name) || picked.length >= MAX_TAGS_PER_BILL) {
      dropped.push(name);
      continue;
    }
    picked.push(name);
  }
  return { picked, dropped };
}
