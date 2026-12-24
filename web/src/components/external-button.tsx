import { ExternalLink, type LucideIcon } from "lucide-react";
import { Phrased } from "@/lib/phrase/phrased";
import { PRESS_CLASS } from "./press-style";
import { NewTabNote } from "./ui/new-tab-note";

/** ほかのサイト（市のサイトなど）を新しいタブで開くボタン */
export function ExternalButton({
  href,
  icon: Icon,
  label,
}: {
  href: string;
  icon: LucideIcon;
  label: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`flex min-h-12 items-center gap-3 rounded-2xl px-4 py-3 text-base font-bold ${PRESS_CLASS}`}
    >
      <Icon className="size-5 shrink-0 text-primary-accent" aria-hidden />
      <span className="min-w-0 flex-1">
        <Phrased text={label} />
        <NewTabNote />
      </span>
      <ExternalLink
        className="size-4 shrink-0 text-primary-accent"
        aria-hidden
      />
    </a>
  );
}
