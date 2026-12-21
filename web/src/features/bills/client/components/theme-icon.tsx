import { themeIcon } from "../../shared/utils/theme-icon";

/**
 * テーマ名の前に置く線の絵（文字と同じ高さ・読み上げない）。
 * 線の絵を決めていないテーマは、データの絵文字をそのまま出す。
 */
export function ThemeIcon({ text, emoji }: { text: string; emoji: string }) {
  const Icon = themeIcon(text);
  if (Icon) {
    return (
      <Icon
        className="mr-1 inline size-[1.15em] align-[-0.2em] text-primary-accent"
        aria-hidden
      />
    );
  }
  return emoji ? (
    <span aria-hidden="true" className="mr-0.5">
      {emoji}
    </span>
  ) : null;
}
