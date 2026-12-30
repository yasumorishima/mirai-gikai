import { ArrowRight } from "lucide-react";
import type { Route } from "next";
import Image from "next/image";
import type { ReactNode } from "react";
import Link from "@/components/link";
import { Button } from "@/components/ui/button";
import { NewTabNote } from "@/components/ui/new-tab-note";

interface LinkButtonProps {
  href: string;
  /** 飾りのアイコン（文字があるので読み上げない） */
  icon: {
    src: string;
    width: number;
    height: number;
    /** 一色の絵。ダークでは白く見せる（黒や紺のままだと暗い背景に沈む） */
    monochrome?: boolean;
  };
  children: ReactNode;
  target?: string;
  rel?: string;
}

export function LinkButton({
  href,
  icon,
  children,
  target = "_blank",
  rel = "noopener noreferrer",
}: LinkButtonProps) {
  const body = (
    <>
      <Image
        src={icon.src}
        alt=""
        width={icon.width}
        height={icon.height}
        className={`flex-shrink-0${icon.monochrome ? " dark:brightness-0 dark:invert" : ""}`}
      />
      <span className="text-[0.9375rem] font-bold">{children}</span>
      <ArrowRight aria-hidden className="size-4 flex-shrink-0" />
    </>
  );
  return (
    <Button
      asChild
      variant="outline"
      className="w-fit max-w-full rounded-full px-6 py-3 h-auto whitespace-normal text-center"
    >
      {/* サイトの中のページは、同じタブで開く（戻るボタンで戻れるように） */}
      {href.startsWith("/") ? (
        <Link href={href as Route}>{body}</Link>
      ) : (
        <a href={href} target={target} rel={rel}>
          {body}
          {target === "_blank" && <NewTabNote />}
        </a>
      )}
    </Button>
  );
}
