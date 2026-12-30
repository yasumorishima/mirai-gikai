import type { LucideIcon } from "lucide-react";
import { ExternalLink } from "lucide-react";
import type { Route } from "next";
import type { ReactNode } from "react";
import { IconLabel } from "@/components/icon-label";
import Link from "@/components/link";
import { NewTabNote } from "@/components/ui/new-tab-note";
import { Phrased } from "@/lib/phrase/phrased";
import { crawlRel } from "@/lib/seo/crawl-rules";

/** このサイトについての説明の、1 つのまとまり（見出し・文・小さなリンク） */
export function NoteCard({
  icon,
  heading,
  strong = false,
  joined = false,
  links,
  children,
}: {
  icon: LucideIcon;
  heading: string;
  /** 読みとばしてほしくないもの。左に紺の線を付ける */
  strong?: boolean;
  /** 1 つの箱の中に続けて並べる（箱の枠は外側に付ける。広い画面では 1 つずつの箱になる） */
  joined?: boolean;
  links?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      className={`px-4 pt-3 pb-3 ${
        joined
          ? "border-mirai-panel wide:rounded-xl wide:border wide:bg-white"
          : "rounded-xl border border-mirai-panel bg-white"
      } ${strong ? "border-l-[6px] border-l-mirai-main" : ""}`}
    >
      <h3 className="mb-1 text-base font-bold text-primary-accent">
        <IconLabel icon={icon}>
          <Phrased text={heading} />
        </IconLabel>
      </h3>
      <div className="text-sm leading-relaxed text-mirai-text">{children}</div>
      {links && (
        <div className="-mb-1 flex flex-wrap gap-x-5 print:hidden">{links}</div>
      )}
    </section>
  );
}

/** NoteCard の中の、下線つきの小さなリンク */
export function NoteLink({
  href,
  children,
}: {
  href: string;
  children: string;
}) {
  const className =
    "inline-flex min-h-11 items-center gap-1 text-sm font-bold text-primary-accent underline underline-offset-4";
  if (href.startsWith("/")) {
    return (
      <Link href={href as Route} rel={crawlRel(href)} className={className}>
        <span>{children}</span>
      </Link>
    );
  }
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
    >
      <span>
        {children}
        <NewTabNote />
      </span>
      <ExternalLink className="size-3.5 shrink-0" aria-hidden />
    </a>
  );
}
