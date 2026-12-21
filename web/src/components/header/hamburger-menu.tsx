"use client";

import {
  CalendarClock,
  CalendarDays,
  Library,
  Menu,
  Search,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { IconLabel } from "@/components/icon-label";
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
import { ColorSchemeToggle } from "@/lib/color-scheme/color-scheme-toggle";
import { routes } from "@/lib/routes";

interface HamburgerMenuProps {
  sessions: CouncilSession[];
  /** ヘッダーの 2 行目に「詳しく」も並ぶページか（文字を大きくすると入りきらない） */
  crowded?: boolean;
}

export function HamburgerMenu({ sessions, crowded }: HamburgerMenuProps) {
  const yearGroups = groupSessionsByYear(sessions);
  // 行き先を押したら閉じる（ページが変わってもヘッダーは残るので、開いたままになっていた）
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-10 w-10"
          aria-label="メニューを開く"
        >
          <Menu className="h-5 w-5" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-56" align="end" aria-label="メニュー">
        <div className="flex flex-col gap-3">
          {/* 狭い画面ではヘッダーの 2 行目に入らないので、ここに出す（header-client と同じ条件） */}
          <div
            className={`min-[360px]:hidden border-b border-mirai-border pb-3 ${crowded ? "large-font:max-[408px]:block" : ""}`}
          >
            <ColorSchemeToggle />
          </div>
          <Link
            href={routes.search()}
            onClick={close}
            className="group block text-base font-semibold py-2"
          >
            <IconLabel icon={Search} textClassName="group-hover:underline">
              議案を言葉で探す
            </IconLabel>
          </Link>
          <Link
            href={routes.schedule()}
            onClick={close}
            className="group block text-base font-semibold py-2"
          >
            <IconLabel
              icon={CalendarClock}
              textClassName="group-hover:underline"
            >
              定例会の日程
            </IconLabel>
          </Link>
          <Link
            href={routes.upcomingChanges()}
            onClick={close}
            className="group block text-base font-semibold py-2"
          >
            <IconLabel
              icon={CalendarDays}
              textClassName="group-hover:underline"
            >
              これから変わること
            </IconLabel>
          </Link>
          {yearGroups.length > 0 && (
            <div>
              <p className="text-sm font-semibold text-gray-600 mb-1">
                <IconLabel icon={Library}>年ごとの議案</IconLabel>
              </p>
              {/* 年だけ並べる。回はそれぞれのページで選ぶ（見出しの文字の下にそろえる） */}
              <ul className="flex flex-col pl-7">
                {yearGroups.map((group) => {
                  const latest = group.sessions[group.sessions.length - 1];
                  return (
                    <li key={group.year}>
                      <Link
                        href={routes.sessionBills(latest.slug)}
                        onClick={close}
                        className="block text-base py-2 hover:underline"
                      >
                        {withWesternYear(group.year)}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
