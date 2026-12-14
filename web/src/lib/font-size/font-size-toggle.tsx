"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  FONT_SIZE_STORAGE_KEY,
  type FontSize,
  parseFontSize,
} from "./font-size";

function apply(size: FontSize) {
  if (size === "large") {
    document.documentElement.dataset.fontSize = "large";
  } else {
    delete document.documentElement.dataset.fontSize;
  }
}

/**
 * 文字を大きくする／標準に戻すボタン（ヘッダーに常に出す）。
 * 「A」の大小で図示し、押すとどちらになるかを文字で添える。
 */
export function FontSizeToggle() {
  const [size, setSize] = useState<FontSize>("normal");

  // 開いた直後のスクリプトが付けた印に合わせる
  useEffect(() => {
    setSize(parseFontSize(document.documentElement.dataset.fontSize));
  }, []);

  const isLarge = size === "large";

  const toggle = () => {
    const next: FontSize = isLarge ? "normal" : "large";
    setSize(next);
    // 先に画面に効かせる（保存できないブラウザでも、開いている間は効く）
    apply(next);
    try {
      localStorage.setItem(FONT_SIZE_STORAGE_KEY, next);
    } catch {
      // 保存できなくても切り替えは効いている
    }
  };

  return (
    <Button
      variant="ghost"
      onClick={toggle}
      // 名前は変えず、押されているか（大きくなっているか）で今の状態を伝える
      aria-label="文字を大きくする"
      aria-pressed={isLarge}
      title={isLarge ? "文字を標準の大きさに戻す" : "文字を大きくする"}
      className="h-11 gap-1 rounded-lg px-2 text-black"
    >
      <span className="flex items-baseline gap-0.5 font-bold" aria-hidden>
        <span className="text-xs leading-none">A</span>
        <span className="text-lg leading-none">A</span>
      </span>
      <span className="text-sm font-bold">{isLarge ? "標準" : "大きく"}</span>
    </Button>
  );
}
