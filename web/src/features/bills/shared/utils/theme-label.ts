/** テーマ名の末尾の絵文字（異体字セレクタ・結合子・肌の色の指定を含む） */
const TRAILING_EMOJI =
  /((?:\p{Extended_Pictographic}|\p{Emoji_Presentation})(?:\uFE0F|\u200D|\p{Extended_Pictographic}|\p{Emoji_Modifier})*)$/u;

/**
 * テーマ名（「子育て・教育👶」のように末尾に絵文字が付く）を、文字と絵文字に分ける。
 * 画面読み上げで絵文字を「赤ちゃん」などと読ませないよう、絵文字は別に描いて読み上げから外す。
 */
export function splitThemeLabel(label: string): {
  text: string;
  emoji: string;
} {
  const match = label.match(TRAILING_EMOJI);
  if (!match || match.index === undefined || match.index === 0) {
    return { text: label, emoji: "" };
  }
  return { text: label.slice(0, match.index).trimEnd(), emoji: match[1] };
}
