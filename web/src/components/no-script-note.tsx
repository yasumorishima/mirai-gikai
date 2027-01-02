import type { ReactNode } from "react";

/** JavaScript が動かないブラウザにだけ出す知らせ。動くブラウザでは何も出ない */
export function NoScriptNote({ children }: { children: ReactNode }) {
  return (
    <noscript>
      <p className="rounded-2xl border border-mirai-panel bg-white p-4 text-base leading-relaxed">
        {children}
      </p>
    </noscript>
  );
}
