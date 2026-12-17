import { splitThemeLabel } from "../../shared/utils/theme-label";

/**
 * テーマ名を、絵文字を読み上げから外して描く（見た目は「子育て・教育👶」のまま）。
 * 画面読み上げでは「子育て・教育」とだけ読む。
 */
export function ThemeLabelText({ label }: { label: string }) {
  const { text, emoji } = splitThemeLabel(label);
  return (
    <>
      {text}
      {emoji && <span aria-hidden="true">{emoji}</span>}
    </>
  );
}
