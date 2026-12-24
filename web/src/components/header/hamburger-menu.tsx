"use client";

import {
  CalendarClock,
  CalendarDays,
  Languages,
  Library,
  Mail,
  Menu,
  Search,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { IconLabel } from "@/components/icon-label";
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
import { routes } from "@/lib/routes";

interface HamburgerMenuProps {
  sessions: CouncilSession[];
}

/** メニューの行。押せると分かる色にする */
const MENU_ROW_CLASS = `flex min-h-12 items-center rounded-xl px-3 py-2 text-base font-semibold ${PRESS_CLASS}`;

export function HamburgerMenu({ sessions }: HamburgerMenuProps) {
  const yearGroups = groupSessionsByYear(sessions);
  // 行き先を押したら閉じる（ページが変わってもヘッダーは残るので、開いたままになっていた）
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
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
        className="w-60 max-w-[calc(100vw-1rem)] max-h-(--radix-popover-content-available-height) overflow-y-auto"
        align="end"
        aria-label="メニュー"
      >
        <div className="flex flex-col gap-3">
          <Link
            href={routes.search()}
            onClick={close}
            className={MENU_ROW_CLASS}
          >
            <IconLabel icon={Search}>議案を言葉で探す</IconLabel>
          </Link>
          <Link
            href={routes.schedule()}
            onClick={close}
            className={MENU_ROW_CLASS}
          >
            <IconLabel icon={CalendarClock}>定例会の日程</IconLabel>
          </Link>
          <Link
            href={routes.upcomingChanges()}
            onClick={close}
            className={MENU_ROW_CLASS}
          >
            <IconLabel icon={CalendarDays}>これから変わること</IconLabel>
          </Link>
          {/* 日本語が読みにくい人が見つけられるように、その言葉で書く */}
          <Link
            href={routes.languages()}
            onClick={close}
            className={MENU_ROW_CLASS}
          >
            <IconLabel icon={Languages}>
              <span translate="no" className="[word-break:keep-all]">
                <span lang="en">English</span>・<span lang="zh-Hans">中文</span>
                ・<span lang="ko">한국어</span>
              </span>
            </IconLabel>
          </Link>
          {yearGroups.length > 0 && (
            <div>
              <p className="mb-2 text-sm font-semibold text-gray-600">
                <IconLabel icon={Library}>年ごとの議案</IconLabel>
              </p>
              {/* 年だけ並べる。回はそれぞれのページで選ぶ（2 つずつ並べて、下の行き先まで見えるように） */}
              <ul className="grid grid-cols-2 gap-2">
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
                          {withWesternYear(group.year).slice(group.year.length)}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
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
  );
}
