import { splitThemeLabel } from "../../shared/utils/theme-label";
import { ThemeIcon } from "./theme-icon";

/**
 * テーマ名を、前に線の絵を添えて描く（「👶子育て・教育」の絵文字の代わり）。
 * 絵は読み上げない。画面読み上げでは「子育て・教育」とだけ読む。
 * 1 つの span で包み、flex にはしない（ボタンなど flex の中で、ふりがなが字ごとにばらけないように）。
 */
export function ThemeLabelText({ label }: { label: string }) {
  const { text, emoji } = splitThemeLabel(label);
  return (
    <span>
      <ThemeIcon text={text} emoji={emoji} />
      {text}
    </span>
  );
}
