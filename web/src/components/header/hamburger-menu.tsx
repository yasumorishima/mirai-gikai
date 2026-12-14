"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import type { CouncilSession } from "@/features/council-sessions/shared/types";
import { groupSessionsByYear } from "@/features/council-sessions/shared/utils/group-sessions-by-year";
import { RubyToggle } from "@/lib/rubyful";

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
          <RubyToggle />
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
                        href={`/sessions/${latest.slug}/bills`}
                        className="block text-base py-2 hover:underline"
                      >
                        {group.year}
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
