import { cn } from "@/lib/utils";

/**
 * 議案の種別の絵・テーマの絵の隅に出す小さな字（種別の名前か「イメージ」）。
 * 一覧だけを見た人が、議案そのものの写真だと思わないように。
 */
export function ThemePhotoLabel({
  label,
  className,
}: {
  label: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "absolute right-1.5 bottom-1.5 rounded bg-mirai-overlay/60 px-1.5 py-0.5 text-xs leading-none text-mirai-on-overlay",
        className
      )}
    >
      {label}
    </span>
  );
}
