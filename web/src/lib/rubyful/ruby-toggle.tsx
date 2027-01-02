"use client";

import { Check, CircleAlert, Loader2 } from "lucide-react";
import { useId } from "react";
import { Switch } from "@/components/ui/switch";
import { SwitchLabel } from "@/components/ui/switch-label";
import { usePageTranslated } from "@/lib/translation/use-page-translated";
import { useRubyToggle } from "./use-ruby-toggle";

interface RubyToggleProps {
  className?: string;
  /** ヘッダーに置くときは短く太い文字（「詳しく」と同じ見た目） */
  compact?: boolean;
}

export function RubyToggle({ className, compact }: RubyToggleProps) {
  const { rubyEnabled, ready, applying, notice, handleRubyToggle } =
    useRubyToggle();
  const id = useId();
  // 翻訳しているあいだは付けない（文がこわれる）ので、スイッチも出さない
  const translated = usePageTranslated();
  if (translated) return null;

  const control = (
    <Switch
      id={id}
      checked={rubyEnabled}
      onCheckedChange={handleRubyToggle}
      aria-label="ふりがな表示の切り替え"
      // 保存された設定を読むまでの印。globals.css が、初めから「入」の見た目にする
      // （開いた直後に左→右と動いて見えない）
      data-saved-switch={ready ? undefined : "ruby"}
      suppressHydrationWarning
    />
  );

  // ふりがなは付くまで数秒かかるので、そのあいだ画面の下に出しておく
  // （読み上げにも伝わるように status にする）
  const status = (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4"
    >
      {(applying || notice) && (
        <span className="inline-flex items-center gap-2 rounded-full bg-foreground px-4 py-2 text-sm font-bold text-background shadow-lg">
          {applying ? (
            <Loader2
              className="size-4 shrink-0 animate-spin motion-reduce:animate-none"
              aria-hidden
            />
          ) : notice === "done" ? (
            <Check className="size-4 shrink-0" aria-hidden />
          ) : (
            <CircleAlert className="size-4 shrink-0" aria-hidden />
          )}
          <span>
            {applying
              ? "ふりがなを付けています…"
              : notice === "done"
                ? "ふりがなを付けました"
                : "ふりがなを付けられませんでした。電波を確かめて、もう一度入れてください"}
          </span>
        </span>
      )}
    </div>
  );

  if (compact) {
    return (
      <div className={`flex items-center gap-2 ${className ?? ""}`}>
        <SwitchLabel htmlFor={id}>
          <span className="whitespace-nowrap text-sm font-bold">ふりがな</span>
          {control}
        </SwitchLabel>
        {status}
      </div>
    );
  }

  return (
    <div
      className={`flex items-center justify-between space-x-4 ${className ?? ""}`}
    >
      <div className="space-y-0.5">
        <div className="text-sm font-medium">ふりがな表示</div>
      </div>
      {control}
      {status}
    </div>
  );
}
