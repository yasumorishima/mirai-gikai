import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { routes } from "@/lib/routes";
import type { CouncilSession } from "../../shared/types";
import { groupSessionsByYear } from "../../shared/utils/group-sessions-by-year";

interface SessionYearNavProps {
  sessions: CouncilSession[];
  /** いま見ている定例会（ボタンを塗り、その年を開いておく） */
  currentSlug?: string;
  /** 見出しの文言 */
  heading?: string;
}

/**
 * 年ごとに、各回の議案一覧へのボタンを並べる。
 * 最新の年（いま見ている回があればその年）だけ開き、ほかの年は畳む。
 */
export function SessionYearNav({
  sessions,
  currentSlug,
  heading = "定例会ごとの議案",
}: SessionYearNavProps) {
  const groups = groupSessionsByYear(sessions);
  if (groups.length === 0) return null;

  const openYear =
    groups.find((g) => g.sessions.some((s) => s.slug === currentSlug))?.year ??
    groups[0].year;

  return (
    <nav aria-label="定例会ごとの議案一覧">
      <h2 className="text-lg font-bold text-black mb-2">{heading}</h2>
      <ul className="flex flex-col">
        {groups.map((group) => (
          <li key={group.year} className="border-t border-mirai-border">
            <details className="group" open={group.year === openYear}>
              <summary className="flex h-12 cursor-pointer list-none items-center justify-between text-base font-bold text-black [&::-webkit-details-marker]:hidden">
                {group.year}
                <ChevronDown
                  className="h-5 w-5 transition-transform group-open:rotate-180"
                  aria-hidden
                />
              </summary>
              <ul className="flex flex-wrap gap-2 pb-3">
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
            </details>
          </li>
        ))}
      </ul>
    </nav>
  );
}
