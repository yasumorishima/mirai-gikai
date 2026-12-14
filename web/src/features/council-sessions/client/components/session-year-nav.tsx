import Link from "next/link";
import { routes } from "@/lib/routes";
import type { CouncilSession } from "../../shared/types";
import { groupSessionsByYear } from "../../shared/utils/group-sessions-by-year";

interface SessionYearNavProps {
  sessions: CouncilSession[];
  /** いま見ている定例会（ボタンを塗る） */
  currentSlug?: string;
  /** 見出しの文言 */
  heading?: string;
}

/**
 * 年ごとに、各回の議案一覧へのボタンを並べる（1 年 1 行）
 */
export function SessionYearNav({
  sessions,
  currentSlug,
  heading = "年と回を選んで議案を見る",
}: SessionYearNavProps) {
  const groups = groupSessionsByYear(sessions);
  if (groups.length === 0) return null;

  return (
    <nav aria-label="定例会ごとの議案一覧">
      <h2 className="text-lg font-bold text-black mb-3">{heading}</h2>
      <ul className="flex flex-col gap-2">
        {groups.map((group) => (
          <li key={group.year} className="flex items-center gap-2">
            <span className="w-[5.5em] shrink-0 text-base font-bold text-black">
              {group.year}
            </span>
            <ul className="flex flex-wrap gap-2">
              {group.sessions.map((session) => {
                const isCurrent = session.slug === currentSlug;
                return (
                  <li key={session.slug}>
                    <Link
                      href={routes.sessionBills(session.slug)}
                      aria-label={`${session.label}（${session.name}）の議案一覧`}
                      aria-current={isCurrent ? "page" : undefined}
                      className={`inline-flex h-11 min-w-[4.5em] items-center justify-center rounded-full border px-3 text-base font-bold ${
                        isCurrent
                          ? "border-black bg-black text-white"
                          : "border-mirai-border bg-white text-black hover:bg-mirai-surface-muted"
                      }`}
                    >
                      {session.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ul>
    </nav>
  );
}
