import { cn } from "@/lib/utils";

/**
 * テーマのイメージ写真の隅に出す小さな「イメージ」の文字。
 * 一覧だけを見た人が、議案に関わる写真だと思わないように。
 */
export function ThemePhotoLabel({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "absolute right-1.5 bottom-1.5 rounded bg-mirai-overlay/60 px-1.5 py-0.5 text-xs leading-none text-mirai-on-overlay",
        className
      )}
    >
      イメージ
    </span>
  );
}
