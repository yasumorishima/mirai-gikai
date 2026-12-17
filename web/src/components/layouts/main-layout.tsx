"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { siteConfig } from "@/config/site.config";
import {
  isInterviewSection,
  isMainPage,
  printPageUrl,
} from "@/lib/page-layout-utils";
import { cn } from "@/lib/utils";

interface MainLayoutProps {
  children: ReactNode;
}

export function MainLayout({ children }: MainLayoutProps) {
  const pathname = usePathname();
  const useSidebarLayout = isMainPage(pathname) && siteConfig.features.aiChat;
  const isInterview = isInterviewSection(pathname);

  return (
    <div
      className={cn(
        "relative max-w-[700px] mx-auto md:mt-24",
        // インタビューページ以外ではshadowを表示
        !isInterview && "sm:shadow-lg print:shadow-none",
        // TOPページと議案詳細ページのみ、チャットサイドバー用のオフセット
        useSidebarLayout && "pc:mr-[500px] xl:ml-[calc(calc(100vw-1180px)/2)]"
      )}
    >
      {/* 紙に刷ったときだけ、どのサイトのどのページかを上に書く（紙からページに戻れるように） */}
      <p className="hidden print:block px-4 pb-4 text-sm text-mirai-text">
        {siteConfig.siteName}
        <span className="ml-3 break-all">{printPageUrl(pathname)}</span>
      </p>
      {children}
    </div>
  );
}
