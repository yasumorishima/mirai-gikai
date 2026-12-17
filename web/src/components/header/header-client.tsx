"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { siteConfig } from "@/config/site.config";
import { DifficultySelector } from "@/features/bill-difficulty/client/components/difficulty-selector";
import type { DifficultyLevelEnum } from "@/features/bill-difficulty/shared/types";
import type { CouncilSession } from "@/features/council-sessions/shared/types";
import { InterviewHeaderActions } from "@/features/interview-session/client/components/interview-header-actions";
import { ColorSchemeToggle } from "@/lib/color-scheme/color-scheme-toggle";
import { FontSizeToggle } from "@/lib/font-size/font-size-toggle";
import { isInterviewPage, isMainPage } from "@/lib/page-layout-utils";
import { routes } from "@/lib/routes";
import { RubyToggle } from "@/lib/rubyful";
import { HamburgerMenu } from "./hamburger-menu";

/** 「みらい議会」と「＠横浜市」の間だけで折る */
function SiteName({ name }: { name: string }) {
  const at = name.indexOf("＠");
  if (at < 0) return name;
  return (
    <>
      <span className="whitespace-nowrap">{name.slice(0, at)}</span>
      <wbr />
      <span className="whitespace-nowrap">{name.slice(at)}</span>
    </>
  );
}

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
    <header className="px-3 fixed top-4 left-0 right-0 z-40 max-w-[1440px] mx-auto print:hidden">
      <div className="rounded-2xl bg-white shadow-sm mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo / Site Title */}
          <div className="flex items-center">
            <Link
              href={routes.home()}
              // 名前は見えている「みらい議会＠横浜市」のまま（声で操作する人が見えている名前で押せるように）
              className="flex items-center space-x-2"
            >
              {siteConfig.features.showTeamMiraiSection && (
                <Image
                  src="/img/logo.svg"
                  // 隣にサイト名の文字があるので、読み上げで二度読まない
                  alt=""
                  width={42}
                  height={36}
                />
              )}
              {/* 狭い画面で 2 行になるときは「＠」の前で折る（言葉の途中で切らない） */}
              <div className="text-xl font-bold leading-tight">
                <SiteName name={siteConfig.siteName} />
              </div>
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
              <ColorSchemeToggle />
            </div>
            {showInterviewActions && <InterviewHeaderActions />}
            <FontSizeToggle />
            <HamburgerMenu
              sessions={sessions}
              crowded={showDifficultySelector}
            />
          </nav>
        </div>
        {/* スマホでは 2 行目に、メニューを開かなくても見えるように置く */}
        <div className="flex md:hidden items-center justify-end gap-x-4 border-t border-mirai-border h-12">
          <RubyToggle compact />
          {showDifficultySelector && (
            <DifficultySelector currentLevel={difficultyLevel} />
          )}
          {/*
            360px 未満は 3 つ並ばないので、≡ のメニューの中に出す。
            文字を「大きく」していて「詳しく」もあるときは 408px 未満で同じにする
          */}
          <div
            className={`hidden min-[360px]:flex ${showDifficultySelector ? "large-font:max-[408px]:hidden" : ""}`}
          >
            <ColorSchemeToggle />
          </div>
        </div>
      </div>
    </header>
  );
}
