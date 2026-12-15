"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { ColorSchemeToggle } from "@/lib/color-scheme/color-scheme-toggle";
import { routes } from "@/lib/routes";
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

interface HamburgerMenuProps {
  sessions: CouncilSession[];
}

export function HamburgerMenu({ sessions }: HamburgerMenuProps) {
  const yearGroups = groupSessionsByYear(sessions);

  return (
    <Popover>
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
      <PopoverContent className="w-56" align="end">
        <div className="flex flex-col gap-3">
          {/* とても狭い画面ではヘッダーの 2 行目に入らないので、ここに出す */}
          <div className="min-[360px]:hidden border-b border-mirai-border pb-3">
            <ColorSchemeToggle />
          </div>
          <Link
            href={routes.search()}
            className="block text-base font-semibold py-2 hover:underline"
          >
            議案を言葉で探す
          </Link>
          {yearGroups.length > 0 && (
            <div>
              <p className="text-sm font-semibold text-gray-600 mb-1">
                年ごとの議案
              </p>
              {/* 年だけ並べる。回はそれぞれのページで選ぶ */}
              <ul className="flex flex-col">
                {yearGroups.map((group) => {
                  const latest = group.sessions[group.sessions.length - 1];
                  return (
                    <li key={group.year}>
                      <Link
                        href={routes.sessionBills(latest.slug)}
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
