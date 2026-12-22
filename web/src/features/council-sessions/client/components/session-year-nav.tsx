import { ChevronDown, Landmark } from "lucide-react";
import Link from "next/link";
import { IconLabel } from "@/components/icon-label";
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

const SUMMARY_CLASS =
  "flex h-12 cursor-pointer list-none items-center justify-between text-base font-bold text-black [&::-webkit-details-marker]:hidden";

function Chevron({ openClass }: { openClass: string }) {
  return (
    <ChevronDown
      className={`h-5 w-5 transition-transform ${openClass}`}
      aria-hidden
    />
  );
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
              className={`inline-flex h-11 min-w-[4.5em] items-center justify-center rounded-full border px-3 text-base font-bold ${
                isCurrent
                  ? "border-black bg-black text-white"
                  : "border-mirai-border bg-white text-black hover:bg-mirai-surface-muted"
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
          className="group/past border-t border-mirai-border"
          open={currentPastYear !== undefined}
        >
          <summary className={SUMMARY_CLASS}>
            <span>過去の年</span>
            <Chevron openClass="group-open/past:rotate-180" />
          </summary>
          <ul className="flex flex-col pl-3">
            {past.map((group) => (
              <li key={group.year} className="border-t border-mirai-border">
                <details
                  className="group/year"
                  open={group.year === currentPastYear}
                >
                  <summary className={SUMMARY_CLASS}>
                    <span>{withWesternYear(group.year)}</span>
                    <Chevron openClass="group-open/year:rotate-180" />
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
