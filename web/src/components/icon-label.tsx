import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/**
 * 見出しや行き先の文字の前に、線の絵を添える（見て分かりやすくするため）。
 * 絵は飾りなので読み上げない。絵文字は機種で見た目が変わり、名前が読み上げられるので使わない。
 * 文字は span に入れる（flex の中にじかに置くと、ふりがなが字ごとにばらける）。
 */
export function IconLabel({
  icon: Icon,
  children,
  textClassName,
}: {
  icon: LucideIcon;
  children: ReactNode;
  /** 文字の span に付ける class（下線は inline-flex の中に引き継がれないので、group-hover:underline などはここに） */
  textClassName?: string;
}) {
  return (
    <span className="inline-flex items-center gap-2">
      <Icon className="size-5 shrink-0 text-primary-accent" aria-hidden />
      <span className={textClassName}>{children}</span>
    </span>
  );
}
