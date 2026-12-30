import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { FOLD_SUMMARY_GIST_CLASS, FoldMark } from "@/components/fold-mark";
import { IconLabel } from "@/components/icon-label";
import { Phrased } from "@/lib/phrase/phrased";

/** 白い欄の折りたたみ。見出しと、閉じたままでも読める一言を出す */
export function FoldCard({
  id,
  icon,
  heading,
  gist,
  level = 2,
  size = level === 2 ? "lg" : "base",
  open,
  className = "",
  children,
}: {
  /** 開け閉めを覚えておくための名前（FoldMemory） */
  id: string;
  icon?: LucideIcon;
  heading: string;
  gist: string;
  /** 見出しの段 */
  level?: 2 | 3;
  /** 見出しの字の大きさ（書かなければ、段に合わせる） */
  size?: "base" | "lg";
  open?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const Heading = `h${level}` as const;
  return (
    <details
      id={id}
      open={open}
      className={`rounded-2xl border border-mirai-panel bg-white ${className}`}
    >
      <summary className={FOLD_SUMMARY_GIST_CLASS}>
        <Heading
          className={
            size === "lg" ? "text-lg font-bold" : "text-base font-bold"
          }
        >
          {icon ? (
            <IconLabel icon={icon}>
              <Phrased text={heading} />
            </IconLabel>
          ) : (
            <Phrased text={heading} />
          )}
        </Heading>
        <span className="row-span-2">
          <FoldMark />
        </span>
        <span className="text-sm text-mirai-text">
          <Phrased text={gist} />
        </span>
      </summary>
      <div className="flex flex-col gap-3 px-3 pb-4">{children}</div>
    </details>
  );
}
