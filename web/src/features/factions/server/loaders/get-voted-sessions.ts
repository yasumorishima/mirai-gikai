import "server-only";
import { cache } from "react";
import { getAllCouncilSessions } from "@/features/council-sessions/server/loaders/get-all-council-sessions";
import { getVotedSessions } from "@/features/council-sessions/server/loaders/get-session-results";

/** 会派の賛否の記録がある定例会（新しい回が先） */
export const getSessionsWithVotes = cache(async () => {
  const bySlug = new Map(
    (await getAllCouncilSessions()).map((s) => [s.slug, s])
  );
  return getVotedSessions()
    .flatMap(({ slug, result }) => {
      const session = bySlug.get(slug);
      return session ? [{ ...session, slug, result }] : [];
    })
    .sort((a, b) => b.start_date.localeCompare(a.start_date));
});
