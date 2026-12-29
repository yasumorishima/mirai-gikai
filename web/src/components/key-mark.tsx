import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * 「あと◯日」など、日付に関わる大事な所に付ける黄の印（色の決まりは press-style.ts）。
 * どこにでも付けると目立たなくなるので、1 画面に 1 つか 2 つまでにする。
 */
export function KeyMark({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-block whitespace-nowrap rounded bg-mirai-key px-1.5 font-bold text-mirai-on-key [print-color-adjust:exact] forced-colors:border",
        className
      )}
    >
      {children}
    </span>
  );
}
