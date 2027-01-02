import { Button } from "@/components/ui/button";
import { RELOAD_ATTR, RELOAD_NOTE_ATTR } from "./early-press";

/**
 * ページのスクリプトが届かず、ボタンが動かないときの知らせ。
 * いつも HTML に入れておき、届かなかった印が付いたときだけ CSS で出す（globals.css）
 */
export function ScriptFailedNotice() {
  return (
    <div
      role="alert"
      className="script-failed fixed inset-x-4 bottom-4 z-[60] mx-auto max-w-lg items-center justify-between gap-3 rounded-2xl bg-black p-4 text-base leading-relaxed font-bold text-white shadow-lg print:hidden"
    >
      <div className="[word-break:auto-phrase]" {...{ [RELOAD_NOTE_ATTR]: "" }}>
        ページの一部が届かず、動かないボタンがあります。
      </div>
      <Button
        type="button"
        variant="outline"
        className="h-11 shrink-0"
        {...{ [RELOAD_ATTR]: "" }}
      >
        読み直す
      </Button>
    </div>
  );
}
