import type { ReactNode } from "react";

/**
 * スイッチと、その横の字をまとめて押せるようにする入れ物。
 * スイッチの絵は高さ 24px で押しづらいので、字と上下の空きを押しても切り替わるようにする。
 * 並べる向きとすき間は外側に合わせる（狭い画面のヘッダーでは、外側が縦に並べ替える）。
 */
export function SwitchLabel({
  htmlFor,
  children,
}: {
  /** 中のスイッチの id */
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="flex min-h-11 cursor-pointer select-none items-center justify-center gap-[inherit] [flex-direction:inherit]"
    >
      {children}
    </label>
  );
}
