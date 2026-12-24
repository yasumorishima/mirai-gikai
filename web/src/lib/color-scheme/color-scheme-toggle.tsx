"use client";

import { useEffect, useId, useState } from "react";
import { Switch } from "@/components/ui/switch";
import { SwitchLabel } from "@/components/ui/switch-label";
import {
  COLOR_SCHEME_STORAGE_KEY,
  type ColorScheme,
  parseColorScheme,
} from "./color-scheme";

function apply(scheme: ColorScheme) {
  const root = document.documentElement;
  root.classList.toggle("dark", scheme === "dark");
  root.style.colorScheme = scheme === "dark" ? "dark" : "";
  // 刷り終わりの知らせが来ないまま切り替えたとき、次の印刷の後に古い明るさへ戻さない
  delete root.dataset.printDark;
}

/**
 * 画面を暗くする／明るく戻すスイッチ（ヘッダーに「ふりがな」と並べて出す）。
 */
export function ColorSchemeToggle() {
  const [scheme, setScheme] = useState<ColorScheme>("light");
  const [ready, setReady] = useState(false);
  const id = useId();

  // 開いた直後のスクリプトが付けた印に合わせる。ヘッダーにはスマホ用と
  // パソコン用のスイッチが別々にあるので、html の印が変わったら両方とも合わせる
  useEffect(() => {
    const root = document.documentElement;
    const sync = () =>
      setScheme(
        parseColorScheme(root.classList.contains("dark") ? "dark" : "light")
      );
    sync();
    setReady(true);
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  const onChange = (checked: boolean) => {
    const next: ColorScheme = checked ? "dark" : "light";
    setScheme(next);
    // 先に画面に効かせる（保存できないブラウザでも、開いている間は効く）
    apply(next);
    try {
      localStorage.setItem(COLOR_SCHEME_STORAGE_KEY, next);
    } catch {
      // 保存できなくても切り替えは効いている
    }
  };

  return (
    <div className="flex items-center gap-2">
      <SwitchLabel htmlFor={id}>
        <span className="whitespace-nowrap text-sm font-bold">暗く</span>
        {/* 読むまでは同じ大きさの空きだけ置く（開いた直後にスイッチが動いて見えない） */}
        {ready ? (
          <Switch
            id={id}
            checked={scheme === "dark"}
            onCheckedChange={onChange}
            aria-label="画面を暗くする"
          />
        ) : (
          <span className="inline-block h-[1.5rem] w-10 shrink-0" aria-hidden />
        )}
      </SwitchLabel>
    </div>
  );
}
