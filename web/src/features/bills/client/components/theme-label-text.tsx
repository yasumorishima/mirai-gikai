import { splitThemeLabel } from "../../shared/utils/theme-label";

/**
 * テーマ名を、絵文字を読み上げから外して描く（見た目は「子育て・教育👶」のまま）。
 * 画面読み上げでは「子育て・教育」とだけ読む。
 * 1 つの span で包む（ボタンなど flex の中で、文字と絵文字の間にすき間が空かないように）。
 */
export function ThemeLabelText({ label }: { label: string }) {
  const { text, emoji } = splitThemeLabel(label);
  return (
    <span>
      {text}
      {emoji && <span aria-hidden="true">{emoji}</span>}
    </span>
  );
}
