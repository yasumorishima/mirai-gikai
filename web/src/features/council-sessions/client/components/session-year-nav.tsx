import { ChevronRight, Landmark } from "lucide-react";
import { FOLD_SUMMARY_CLASS, FoldMark } from "@/components/fold-mark";
import { IconLabel } from "@/components/icon-label";
import Link from "@/components/link";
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
  /** いま見ている定例会（ボタンを塗り、その年を上に出す） */
  currentSlug?: string;
  /** 見出しの文言。外側に見出しがあるときは null */
  heading?: string | null;
}

function SessionButtons({
  group,
  currentSlug,
}: {
  group: SessionYearGroup;
  currentSlug?: string;
}) {
  return (
    <div role="list" className="flex flex-wrap gap-2 pb-3">
      {group.sessions.map((session) => {
        const isCurrent = session.slug === currentSlug;
        return (
          <div role="listitem" key={session.slug}>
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
          </div>
        );
      })}
    </div>
  );
}

/**
 * いちばん新しい年（過去の回を見ているときは、その回の年）の各回のボタンを出し、
 * ほかの年はまとめて畳む。
 */
export function SessionYearNav({
  sessions,
  currentSlug,
  heading = "定例会ごとの議案",
}: SessionYearNavProps) {
  const groups = groupSessionsByYear(sessions);
  if (groups.length === 0) return null;

  // 見ている回の年を上に出し、ほかの年は畳む
  const shown =
    groups.find((g) => g.sessions.some((s) => s.slug === currentSlug)) ??
    groups[0];
  const others = groups.filter((g) => g !== shown);

  return (
    <nav aria-label="定例会ごとの議案一覧">
      {heading !== null && (
        <h2 className="text-lg font-bold text-black mb-1">
          <IconLabel icon={Landmark}>{heading}</IconLabel>
        </h2>
      )}
      <p className="text-base font-bold text-black py-2">
        {withWesternYear(shown.year)}
      </p>
      <SessionButtons group={shown} currentSlug={currentSlug} />

      {others.length > 0 && (
        <details className="border-t border-mirai-border">
          <summary className={FOLD_SUMMARY_CLASS}>
            <span>{shown === groups[0] ? "過去の年" : "ほかの年"}</span>
            <FoldMark />
          </summary>
          <div role="list" className="flex flex-col pl-3 @max-[13rem]:pl-0">
            {others.map((group) => (
              <div
                role="listitem"
                key={group.year}
                className="border-t border-mirai-border"
              >
                <details>
                  <summary
                    // 横の欄（SideRail）では狭いので、すき間を詰めて枠に収める
                    className={`${FOLD_SUMMARY_CLASS} @max-[13rem]:gap-1 @max-[13rem]:py-1.5 @max-[13rem]:text-sm @max-[13rem]:leading-snug`}
                  >
                    <span>{withWesternYear(group.year)}</span>
                    <FoldMark />
                  </summary>
                  <SessionButtons group={group} currentSlug={currentSlug} />
                </details>
              </div>
            ))}
          </div>
        </details>
      )}
      <AllSessionsLink className="border-t border-mirai-border" />
    </nav>
  );
}

function AllSessionsLink({ className = "" }: { className?: string }) {
  return (
    <Link
      href={routes.sessions()}
      className={`flex min-h-12 items-center gap-1 text-base font-bold text-primary-accent underline underline-offset-4 ${className}`}
    >
      <span>全部の回を見くらべる</span>
      <ChevronRight className="size-4 shrink-0" aria-hidden />
    </Link>
  );
}

/** いちばん新しい年の各回のボタンと、全部の回への入口（トップの「年・定例会」の中） */
export function LatestYearSessions({
  sessions,
}: Pick<SessionYearNavProps, "sessions">) {
  const [latest] = groupSessionsByYear(sessions);
  if (!latest) return null;
  return (
    <div className="flex flex-col">
      <h3 className="pb-2 text-base font-bold text-black">
        {withWesternYear(latest.year)}の定例会
      </h3>
      <SessionButtons group={latest} />
      <AllSessionsLink />
    </div>
  );
}
