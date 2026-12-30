"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { siteConfig } from "@/config/site.config";
import {
  isInterviewSection,
  isMainPage,
  printPageUrl,
} from "@/lib/page-layout-utils";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

/**
 * 紙に書くアドレスの元。env.ts を読むと、ほかの環境変数の名前までブラウザに載るので、
 * 公開してよいこの値だけを直接読む（無いときは env.ts の webUrl と同じ既定）。
 */
const PRINT_BASE_URL =
  process.env.NEXT_PUBLIC_WEB_URL || "http://localhost:3000";

/** 広い画面で、本文の幅の上限を外すページ（中の幅は page-body.tsx とトップの page.tsx で決める） */
const WIDE_PATHS: readonly string[] = [
  routes.home(),
  routes.search(),
  routes.works(),
  routes.facilities(),
  routes.ordinances(),
  routes.petitions(),
  routes.places(),
  routes.upcomingChanges(),
  routes.themes(),
  routes.wards(),
];

/** 定例会の議案一覧。右に横の欄（SideRail）が付くので、欄と合わせて真ん中に来るように左へ寄せる */
const SESSION_BILLS_PATH = /^\/sessions\/[^/]+\/bills$/;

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
        "relative max-w-[700px] mx-auto md:mt-24 print:mt-0 big-text:bg-mirai-surface",
        // インタビューページ以外ではshadowを表示
        !isInterview && "sm:shadow-lg print:shadow-none",
        // 広い画面では、一覧を 2 列にして横の空きを使う
        WIDE_PATHS.includes(pathname) &&
          !useSidebarLayout &&
          "wide:max-w-none wide:shadow-none",
        SESSION_BILLS_PATH.test(pathname) &&
          !useSidebarLayout &&
          "wide:-left-[7.75rem] wide:max-w-[min(57rem,calc(100vw-344px))]",
        // TOPページと議案詳細ページのみ、チャットサイドバー用のオフセット
        useSidebarLayout && "pc:mr-[500px] xl:ml-[calc(calc(100vw-1180px)/2)]"
      )}
    >
      {/* 紙に刷ったときだけ、どのサイトのどのページかを上に書く（紙からページに戻れるように） */}
      <p className="hidden print:block px-4 pb-4 text-sm text-mirai-text">
        {siteConfig.siteName}
        <span className="ml-3 break-all">
          {printPageUrl(pathname, PRINT_BASE_URL)}
        </span>
      </p>
      {children}
    </div>
  );
}
