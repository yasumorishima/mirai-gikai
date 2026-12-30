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
}: {
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <span className="inline-flex max-w-full items-center gap-2">
      <Icon className="size-5 shrink-0 text-primary-accent" aria-hidden />
      <span className="min-w-0 big-text:[overflow-wrap:anywhere]">
        {children}
      </span>
    </span>
  );
}
