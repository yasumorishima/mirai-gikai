"use client";

import { Switch } from "@/components/ui/switch";
import { useRubyToggle } from "./use-ruby-toggle";

interface RubyToggleProps {
  className?: string;
  /** ヘッダーに置くときは短く太い文字（「詳しく」と同じ見た目） */
  compact?: boolean;
}

export function RubyToggle({ className, compact }: RubyToggleProps) {
  const { rubyEnabled, ready, handleRubyToggle } = useRubyToggle();

  // 保存された設定を読むまでは同じ大きさの空きだけ置く。読んだあとに
  // 初めてスイッチを出すので、開いた直後に左→右と動いて見えない
  const control = ready ? (
    <Switch
      checked={rubyEnabled}
      onCheckedChange={handleRubyToggle}
      aria-label="ふりがな表示の切り替え"
    />
  ) : (
    <span className="inline-block h-[1.5rem] w-10 shrink-0" aria-hidden />
  );

  if (compact) {
    return (
      <div className={`flex items-center gap-2 ${className ?? ""}`}>
        <span className="whitespace-nowrap text-sm font-bold">ふりがな</span>
        {control}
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
    </div>
  );
}
