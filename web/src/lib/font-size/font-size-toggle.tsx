"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  FONT_SIZE_STORAGE_KEY,
  type FontSize,
  fontSizeButtonLabel,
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
 * 名前は、見えている言葉の前後に読み上げだけの言葉を足した一文
 * （「文字を大きくする」「文字を標準に戻す」）。aria-label にすると、
 * 日本語は語の区切りが無いため点検（axe）で見えている言葉と食い違うと出る。
 * 名前が押すとどうなるかを表すので、押されているかの印（aria-pressed）は付けない。
 * title は名前と二度読まれるので付けない（見えている言葉がある）。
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

  const label = fontSizeButtonLabel(size);

  return (
    <Button
      variant="ghost"
      onClick={toggle}
      className="h-11 gap-1 rounded-lg px-2 text-black"
    >
      <span className="flex items-baseline gap-0.5 font-bold" aria-hidden>
        <span className="text-xs leading-none">A</span>
        <span className="text-lg leading-none">A</span>
      </span>
      <span className="text-sm font-bold">
        <span className="sr-only">{label.before}</span>
        {label.visible}
        <span className="sr-only">{label.after}</span>
      </span>
    </Button>
  );
}
