import type { ReactNode } from "react";
import { FOLD_SUMMARY_CLASS, FoldMark } from "@/components/fold-mark";
import { Phrased } from "@/lib/phrase/phrased";

/** 長い一覧の「残りの◯件」。押すと、すぐ下に続きが出る */
export function RestFold({
  id,
  label,
  boxed = false,
  children,
}: {
  /** 開け閉めを覚えておくための名前（FoldMemory） */
  id: string;
  label: string;
  /** 箱の中ではなく、ページの地にじかに置くとき。白い箱にする */
  boxed?: boolean;
  children: ReactNode;
}) {
  return (
    <details
      id={id}
      className={
        boxed ? "rounded-2xl border border-mirai-panel bg-white" : undefined
      }
    >
      <summary
        className={`${FOLD_SUMMARY_CLASS} ${boxed ? "px-4 py-2" : "px-1"}`}
      >
        <span>
          <Phrased text={label} />
        </span>
        <FoldMark />
      </summary>
      {boxed ? <div className="px-3 pb-4">{children}</div> : children}
    </details>
  );
}
