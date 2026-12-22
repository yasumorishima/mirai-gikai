export interface TextPart {
  text: string;
  /** ふりがな（付けない所には無い） */
  reading?: string;
}

/** 「{議会|ぎかい}で 話す」のような文を、ふりがなの付く所と付かない所に分ける */
export function parseReadings(source: string): TextPart[] {
  const parts: TextPart[] = [];
  let end = 0;
  for (const m of source.matchAll(/\{([^{}|]+)\|([^{}|]+)\}/g)) {
    if (m.index > end) parts.push({ text: source.slice(end, m.index) });
    parts.push({ text: m[1], reading: m[2] });
    end = m.index + m[0].length;
  }
  if (end < source.length) parts.push({ text: source.slice(end) });
  return parts;
}
