import { ChevronRight } from "lucide-react";
import type { Route } from "next";
import Link from "@/components/link";
import { env } from "@/lib/env";
import { breadcrumbJsonLd } from "@/lib/seo/breadcrumb-json-ld";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
  /** 検索エンジンに伝える今のページの名前（画面に「この議案」と短く出しているとき） */
  currentName?: string;
  className?: string;
}

/**
 * パンくず（今いる場所）。
 * 読み上げでは「現在の位置」の並びとして読まれ、最後の項目が今のページになる。
 */
export function Breadcrumb({ items, currentName, className }: BreadcrumbProps) {
  const named = items.map((item, i) =>
    currentName && i === items.length - 1
      ? { ...item, label: currentName }
      : item
  );
  return (
    <nav aria-label="現在の位置" className={className}>
      <script
        type="application/ld+json"
        // 「<」は breadcrumbJsonLd が逃がす
        dangerouslySetInnerHTML={{
          __html: breadcrumbJsonLd(named, env.webUrl),
        }}
      />
      <div
        role="list"
        className="flex flex-wrap items-center gap-x-2 text-sm text-mirai-text"
      >
        {items.map((item, index) => {
          const isCurrent = index === items.length - 1;
          return (
            <div
              role="listitem"
              key={`${index}-${item.label}`}
              className="flex items-center gap-2"
            >
              {index > 0 && (
                <ChevronRight aria-hidden="true" className="size-4 shrink-0" />
              )}
              {item.href && !isCurrent ? (
                <Link
                  href={item.href as Route}
                  className="inline-block py-2 underline underline-offset-2 hover:opacity-80"
                >
                  {item.label}
                </Link>
              ) : (
                <span aria-current={isCurrent ? "page" : undefined}>
                  {item.label}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </nav>
  );
}
