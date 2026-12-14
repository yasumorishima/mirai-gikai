"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { DifficultySelector } from "@/features/bill-difficulty/client/components/difficulty-selector";
import type { DifficultyLevelEnum } from "@/features/bill-difficulty/shared/types";
import type { CouncilSession } from "@/features/council-sessions/shared/types";
import { InterviewHeaderActions } from "@/features/interview-session/client/components/interview-header-actions";
import { isInterviewPage, isMainPage } from "@/lib/page-layout-utils";
import { RubyToggle } from "@/lib/rubyful";
import { siteConfig } from "@/config/site.config";
import { routes } from "@/lib/routes";
import { HamburgerMenu } from "./hamburger-menu";

interface HeaderClientProps {
  difficultyLevel: DifficultyLevelEnum;
  sessions: CouncilSession[];
}

export function HeaderClient({ difficultyLevel, sessions }: HeaderClientProps) {
  const pathname = usePathname();
  // 議案一覧のカードも説明の詳しさで文が変わるので、そこでも出す
  const showDifficultySelector =
    isMainPage(pathname) || /^\/sessions\/[^/]+\/bills$/.test(pathname);
  const showInterviewActions = isInterviewPage(pathname);

  return (
    <header className="px-3 fixed top-4 left-0 right-0 z-40 max-w-[1440px] mx-auto">
      <div className="rounded-2xl bg-white shadow-sm mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo / Site Title */}
          <div className="flex items-center">
            <Link
              href={routes.home()}
              className="flex items-center space-x-2"
              aria-label="ホーム"
            >
              {siteConfig.features.showTeamMiraiSection && (
                <Image
                  src="/img/logo.svg"
                  alt={siteConfig.siteName}
                  width={42}
                  height={36}
                />
              )}
              <div className="text-xl font-bold">{siteConfig.siteName}</div>
            </Link>
          </div>

          {/* Navigation */}
          <nav
            className="flex items-center space-x-2"
            aria-label="補助ナビゲーション"
          >
            {/* 幅のある画面では 1 行に並べる */}
            <div className="hidden md:flex items-center gap-4 mr-2">
              <RubyToggle compact />
              {showDifficultySelector && (
                <DifficultySelector currentLevel={difficultyLevel} />
              )}
            </div>
            {showInterviewActions && <InterviewHeaderActions />}
            <HamburgerMenu sessions={sessions} />
          </nav>
        </div>
        {/* スマホでは 2 行目に、メニューを開かなくても見えるように置く */}
        <div className="flex md:hidden items-center justify-end gap-5 border-t border-mirai-border h-12">
          <RubyToggle compact />
          {showDifficultySelector && (
            <DifficultySelector currentLevel={difficultyLevel} />
          )}
        </div>
      </div>
    </header>
  );
}
