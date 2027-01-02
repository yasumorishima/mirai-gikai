"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import Link from "@/components/link";
import { PRESS_CLASS, PRESS_SELECTED_CLASS } from "@/components/press-style";
import { siteConfig } from "@/config/site.config";
import { DifficultySelector } from "@/features/bill-difficulty/client/components/difficulty-selector";
import { useDifficultyLevel } from "@/features/bill-difficulty/client/hooks/use-difficulty-level";
import type { CouncilSession } from "@/features/council-sessions/shared/types";
import { InterviewHeaderActions } from "@/features/interview-session/client/components/interview-header-actions";
import { ColorSchemeToggle } from "@/lib/color-scheme/color-scheme-toggle";
import { FontSizeToggle } from "@/lib/font-size/font-size-toggle";
import { isInterviewPage } from "@/lib/page-layout-utils";
import { routes } from "@/lib/routes";
import { RubyToggle } from "@/lib/rubyful";
import { HamburgerMenu } from "./hamburger-menu";
import { MAIN_LINKS } from "./main-links";
import { PhoneSwitches } from "./phone-switches";
import { useHeaderCompact } from "./use-header-compact";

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
  sessions: CouncilSession[];
}

export function HeaderClient({ sessions }: HeaderClientProps) {
  const difficultyLevel = useDifficultyLevel();
  const pathname = usePathname();
  // 「詳しく」はどのページでも同じ所に出す（ページで有ったり無かったりすると
  // 迷う）。議案の説明が無いページで切り替えたら、議案のページで変わると知らせる
  const headerRef = useRef<HTMLElement>(null);
  const compact = useHeaderCompact(headerRef);
  const showInterviewActions = isInterviewPage(pathname);
  // トップのスマホの幅では、スイッチを本文の中に置き、上の帯は 1 行だけにする
  const switchesInPage = pathname === routes.home();

  return (
    // 字をとても大きくしているとき（big-text）は、折り返して高くなるので固定しない。
    // 本文は固定したヘッダーの分を空けてあるので、その分を負の余白で詰める。
    // スマホの幅では、画面の上の端に付けた細い帯にする（浮かせたカードにすると、まわりの余白の分だけ本文が隠れる）
    <header
      ref={headerRef}
      className={`px-3 max-md:px-0 fixed top-4 max-md:top-0 left-0 right-0 z-40 max-w-[1440px] mx-auto print:hidden big-text:relative big-text:top-0 big-text:px-2 big-text:max-md:px-0 big-text:pt-4 big-text:max-md:pt-0 ${
        switchesInPage ? "big-text:max-md:-mb-20" : "big-text:max-md:-mb-36"
      } big-text:md:-mt-20 big-text:md:mb-4`}
    >
      <div className="@container rounded-2xl max-md:rounded-none border max-md:border-x-0 max-md:border-t-0 border-transparent bg-mirai-header mirai-on-dark shadow-sm mx-auto px-4 max-[360px]:px-3 big-text:px-3 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16 max-md:h-14 big-text:h-auto big-text:max-md:h-auto big-text:min-h-16 big-text:flex-wrap big-text:gap-2 big-text:py-2">
          {/* Logo / Site Title */}
          <div className="flex items-center">
            <Link
              href={routes.home()}
              // 名前は見えている「みらい議会＠横浜市」のまま（声で操作する人が見えている名前で押せるように）
              className="flex min-h-12 items-center space-x-2"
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

          {/* 幅のある画面では、主なページへメニューを開かずに行けるように並べる */}
          <nav
            aria-label="主なページ"
            // 画面の幅ではなくヘッダーの箱の幅で決める（箱は 1440px で止まるので、
            // 字を大きくしている人には、どれだけ広い画面でも入らないことがある。メニューからは行ける）
            className="hidden @min-[71.5rem]:flex items-center gap-2 mr-auto ml-6"
          >
            {MAIN_LINKS.map((link) => {
              const current = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={current ? "page" : undefined}
                  className={`${link.wideOnly ? "hidden @min-[82rem]:flex" : "flex"} min-h-11 items-center whitespace-nowrap rounded-full px-3 text-sm font-bold ${
                    current ? PRESS_SELECTED_CLASS : PRESS_CLASS
                  }`}
                >
                  {link.shortLabel}
                </Link>
              );
            })}
          </nav>

          {/* Navigation */}
          <nav
            className="flex items-center gap-2 big-text:ml-auto big-text:flex-wrap big-text:justify-end"
            aria-label="補助ナビゲーション"
          >
            {/* 幅のある画面では 1 行に並べる */}
            <div className="hidden md:flex noscript:hidden items-center gap-4 big-text:flex-wrap big-text:justify-end">
              <RubyToggle compact />
              <DifficultySelector currentLevel={difficultyLevel} />
              <ColorSchemeToggle />
            </div>
            {showInterviewActions && <InterviewHeaderActions />}
            <FontSizeToggle />
            <HamburgerMenu sessions={sessions} />
          </nav>
        </div>
        {/* スマホでは 2 行目に、メニューを開かなくても見えるように置く */}
        {/* 読み進めている間は 2 行目を畳む。中のスイッチは消さず、キーボードで来たら開く。
            横は切らない（端のスイッチのフォーカスの枠が欠けないように） */}
        {!switchesInPage && (
          <div
            data-header-switches={compact ? "folded" : "open"}
            className={`grid md:hidden noscript:hidden transition-[grid-template-rows] duration-200 motion-reduce:transition-none big-text:grid-rows-[1fr] ${
              compact ? "grid-rows-[0fr]" : "grid-rows-[1fr]"
            }`}
          >
            <div className="min-h-0 overflow-x-visible overflow-y-clip">
              <PhoneSwitches
                difficultyLevel={difficultyLevel}
                className="justify-end border-t border-mirai-border"
              />
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
