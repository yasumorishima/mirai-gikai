import { Landmark } from "lucide-react";
import Link from "next/link";
import { FOLD_SUMMARY_CLASS, FoldMark } from "@/components/fold-mark";
import { IconLabel } from "@/components/icon-label";
import { PRESS_CLASS, PRESS_SELECTED_CLASS } from "@/components/press-style";
import { routes } from "@/lib/routes";
import type { CouncilSession } from "../../shared/types";
import {
  groupSessionsByYear,
  type SessionYearGroup,
  withWesternYear,
} from "../../shared/utils/group-sessions-by-year";

interface SessionYearNavProps {
  sessions: CouncilSession[];
  /** いま見ている定例会（ボタンを塗り、その年を開いておく） */
  currentSlug?: string;
  /** 見出しの文言 */
  heading?: string;
}

function SessionButtons({
  group,
  currentSlug,
}: {
  group: SessionYearGroup;
  currentSlug?: string;
}) {
  return (
    <ul className="flex flex-wrap gap-2 pb-3">
      {group.sessions.map((session) => {
        const isCurrent = session.slug === currentSlug;
        return (
          <li key={session.slug}>
            <Link
              href={routes.sessionBills(session.slug)}
              aria-label={`${session.label}（${withWesternYear(session.name)}）の議案一覧`}
              aria-current={isCurrent ? "page" : undefined}
              className={`inline-flex h-11 min-w-[4.5em] items-center justify-center rounded-full px-3 text-base font-bold ${
                isCurrent ? PRESS_SELECTED_CLASS : PRESS_CLASS
              }`}
            >
              <span>{session.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * 今年の各回のボタンを出し、過去の年は「過去の年」にまとめて畳む。
 * 過去の回を見ているときは、その年まで開いておく。
 */
export function SessionYearNav({
  sessions,
  currentSlug,
  heading = "定例会ごとの議案",
}: SessionYearNavProps) {
  const groups = groupSessionsByYear(sessions);
  if (groups.length === 0) return null;

  const [latest, ...past] = groups;
  const currentPastYear = past.find((g) =>
    g.sessions.some((s) => s.slug === currentSlug)
  )?.year;

  return (
    <nav aria-label="定例会ごとの議案一覧">
      <h2 className="text-lg font-bold text-black mb-1">
        <IconLabel icon={Landmark}>{heading}</IconLabel>
      </h2>
      <p className="text-base font-bold text-black py-2">
        {withWesternYear(latest.year)}
      </p>
      <SessionButtons group={latest} currentSlug={currentSlug} />

      {past.length > 0 && (
        <details
          className="border-t border-mirai-border"
          open={currentPastYear !== undefined}
        >
          <summary className={FOLD_SUMMARY_CLASS}>
            <span>過去の年</span>
            <FoldMark />
          </summary>
          <ul className="flex flex-col pl-3 @max-[13rem]:pl-0">
            {past.map((group) => (
              <li key={group.year} className="border-t border-mirai-border">
                <details open={group.year === currentPastYear}>
                  <summary
                    // 横の欄（SideRail）では狭いので、すき間を詰めて枠に収める
                    className={`${FOLD_SUMMARY_CLASS} @max-[13rem]:gap-1 @max-[13rem]:py-1.5 @max-[13rem]:text-sm @max-[13rem]:leading-snug`}
                  >
                    <span>{withWesternYear(group.year)}</span>
                    <FoldMark />
                  </summary>
                  <SessionButtons group={group} currentSlug={currentSlug} />
                </details>
              </li>
            ))}
          </ul>
        </details>
      )}
    </nav>
  );
}
