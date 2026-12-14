"use client";

import { Switch } from "@/components/ui/switch";
import { useRubyToggle } from "./use-ruby-toggle";

interface RubyToggleProps {
  className?: string;
  /** ヘッダーに置くときは短く太い文字（「詳しく」と同じ見た目） */
  compact?: boolean;
}

export function RubyToggle({ className, compact }: RubyToggleProps) {
  const { rubyEnabled, handleRubyToggle } = useRubyToggle();

  if (compact) {
    return (
      <div className={`flex items-center gap-2 ${className ?? ""}`}>
        <span className="text-sm font-bold">ふりがな</span>
        <Switch
          checked={rubyEnabled}
          onCheckedChange={handleRubyToggle}
          aria-label="ふりがな表示の切り替え"
        />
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
      <Switch
        checked={rubyEnabled}
        onCheckedChange={handleRubyToggle}
        aria-label="ふりがな表示の切り替え"
      />
    </div>
  );
}
