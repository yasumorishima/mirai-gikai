"use client";

import { Languages, Library, Mail, Menu } from "lucide-react";
import { useState } from "react";
import { FOLD_SUMMARY_CLASS, FoldMark } from "@/components/fold-mark";
import { IconLabel } from "@/components/icon-label";
import Link from "@/components/link";
import { LOOK_GROUPS } from "@/components/look-pages";
import { PRESS_CLASS } from "@/components/press-style";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import type { CouncilSession } from "@/features/council-sessions/shared/types";
import {
  groupSessionsByYear,
  withWesternYear,
} from "@/features/council-sessions/shared/utils/group-sessions-by-year";
import { routes, SITE_LINKS_ANCHOR } from "@/lib/routes";
import { MAIN_LINKS } from "./main-links";

interface HamburgerMenuProps {
  sessions: CouncilSession[];
}

/** 上に並べた主なページは、組の中ではくり返さない */
const MENU_GROUPS = LOOK_GROUPS.map(({ heading, pages }) => ({
  heading,
  pages: pages.filter((page) => !MAIN_LINKS.some((m) => m.href === page.href)),
}));

/** メニューの行。押せると分かる色にする */
const MENU_ROW_CLASS = `flex min-h-12 items-center rounded-xl px-3 py-2 text-base font-semibold ${PRESS_CLASS}`;

export function HamburgerMenu({ sessions }: HamburgerMenuProps) {
  const yearGroups = groupSessionsByYear(sessions);
  // 行き先を押したら閉じる（ページが変わってもヘッダーは残るので、開いたままになっていた）
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      {/* スクリプトが動かないときは、同じ行き先がある、いちばん下の一覧へ */}
      <a
        href={`#${SITE_LINKS_ANCHOR}`}
        className={`hidden min-h-11 items-center rounded-full px-4 text-sm font-bold noscript:flex ${PRESS_CLASS}`}
      >
        メニュー
      </a>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            className="size-11"
            aria-label="メニューを開く"
          >
            <Menu className="h-5 w-5" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          // 字を大きくしていても画面からはみ出さず、中を送って最後まで選べるように
          className="w-60 big-text:w-[15rem] max-w-[calc(100vw-1rem)] max-h-(--radix-popover-content-available-height) overflow-y-auto"
          align="end"
          aria-label="メニュー"
          // 既定では行き先のリンクを飛ばして、下の折りたたみに入ってしまう
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            if (event.target instanceof HTMLElement) {
              event.target.querySelector("a")?.focus();
            }
          }}
        >
          <div className="flex flex-col gap-3">
            {MAIN_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={close}
                className={MENU_ROW_CLASS}
              >
                <IconLabel icon={link.icon}>{link.label}</IconLabel>
              </Link>
            ))}
            {/* 日本語が読みにくい人が見つけられるように、その言葉で書く */}
            <Link
              href={routes.languages()}
              onClick={close}
              className={MENU_ROW_CLASS}
            >
              <IconLabel icon={Languages}>
                <span translate="no" className="[word-break:keep-all]">
                  <span lang="en">English</span>・
                  <span lang="zh-Hans">中文</span>・
                  <span lang="ko">한국어</span>
                </span>
              </IconLabel>
            </Link>
            {/* 数が多いので畳む。年だけ並べ、回はそれぞれのページで選ぶ */}
            {yearGroups.length > 0 && (
              <details>
                <summary className={FOLD_SUMMARY_CLASS}>
                  <IconLabel icon={Library}>年ごとの議案</IconLabel>
                  <FoldMark />
                </summary>
                <ul className="grid grid-cols-2 gap-2 pt-1">
                  {yearGroups.map((group) => {
                    const latest = group.sessions[group.sessions.length - 1];
                    return (
                      <li key={group.year}>
                        <Link
                          href={routes.sessionBills(latest.slug)}
                          onClick={close}
                          className={`flex min-h-12 flex-col items-center justify-center rounded-xl px-1 py-1 text-center ${PRESS_CLASS}`}
                        >
                          <span className="text-base font-semibold leading-tight">
                            {group.year}
                          </span>
                          <span className="text-sm leading-tight">
                            {withWesternYear(group.year).slice(
                              group.year.length
                            )}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </details>
            )}
            {MENU_GROUPS.map(({ heading, pages }) => (
              <section key={heading} className="flex flex-col gap-2 pt-1">
                <h2 className="text-sm font-bold">{heading}</h2>
                {pages.map((page) => (
                  <Link
                    key={page.href}
                    href={page.href}
                    onClick={close}
                    className={MENU_ROW_CLASS}
                  >
                    <IconLabel icon={page.icon}>{page.label}</IconLabel>
                  </Link>
                ))}
              </section>
            ))}
            <Link
              href={routes.contact()}
              onClick={close}
              className={MENU_ROW_CLASS}
            >
              <IconLabel icon={Mail}>お問い合わせ</IconLabel>
            </Link>
          </div>
        </PopoverContent>
      </Popover>
    </>
  );
}
