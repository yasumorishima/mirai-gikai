/** 1 分に読める字の数（ふつうに読む速さの目安） */
const CHARS_PER_MINUTE = 500;

/** 説明の本文を読むのにかかる分（1 分より短くても 1）。本文が無ければ null */
export function readingMinutes(
  markdown: string | null | undefined
): number | null {
  if (!markdown) return null;
  const chars = markdown
    // リンクは文字だけ数える
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#*|>\-\s]/g, "").length;
  return chars === 0 ? null : Math.max(1, Math.round(chars / CHARS_PER_MINUTE));
}
