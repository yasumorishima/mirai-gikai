import type { ReactNode } from "react";

/** 続けて並ぶ折りたたみやリンクを、1 つの箱の行にまとめる（1 つずつ箱にすると、同じ形が続いて見分けにくい） */
export function FoldGroup({ children }: { children: ReactNode }) {
  return (
    <div className="joined-folds rounded-2xl border border-mirai-panel bg-white">
      {children}
    </div>
  );
}
