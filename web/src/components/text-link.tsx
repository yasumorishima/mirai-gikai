import type { Route } from "next";
import Link from "@/components/link";
import { Phrased } from "@/lib/phrase/phrased";
import { crawlRel } from "@/lib/seo/crawl-rules";

/** 下線つきの、1 行のリンク（ほかの一覧や、絞るのをやめるとき） */
export function TextLink({
  href,
  children,
}: {
  href: string;
  children: string;
}) {
  return (
    <Link
      href={href as Route}
      rel={crawlRel(href)}
      className="flex min-h-11 items-center self-start px-1 text-base font-bold text-primary-accent underline underline-offset-4 print:hidden"
    >
      <span>
        <Phrased text={children} />
      </span>
    </Link>
  );
}
