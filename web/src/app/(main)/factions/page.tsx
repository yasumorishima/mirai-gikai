import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Container } from "@/components/layouts/container";
import { siteConfig } from "@/config/site.config";
import { withWesternYear } from "@/features/council-sessions/shared/utils/group-sessions-by-year";
import { FactionVotes } from "@/features/factions/server/components/faction-votes";
import { getSessionsWithVotes } from "@/features/factions/server/loaders/get-voted-sessions";
import { routes } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo/page-metadata";

type Props = { searchParams: Promise<{ session?: string | string[] }> };

// 定例会と議案の題名を DB から読む（ビルドのときには読まない）
export const dynamic = "force-dynamic";

/** 住所の session の回。知らない回なら、いちばん新しい回 */
async function readSession(searchParams: Props["searchParams"]) {
  const { session } = await searchParams;
  const slug = Array.isArray(session) ? session[0] : session;
  const sessions = await getSessionsWithVotes();
  return {
    sessions,
    asked: sessions.find((s) => s.slug === slug),
  };
}

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const { asked } = await readSession(searchParams);
  return pageMetadata({
    title: asked
      ? `会派の賛否（${withWesternYear(asked.name)}）`
      : "会派の賛否",
    description: `${siteConfig.councilName}の本会議で、どの会派が賛成し、どの会派が反対したかを、定例会ごとに見られます。`,
    path: routes.factions(asked?.slug),
  });
}

export default async function Page({ searchParams }: Props) {
  const { sessions, asked } = await readSession(searchParams);
  const session = asked ?? sessions[0];
  if (!session) notFound();
  return (
    // 上は固定ヘッダーの高さぶん空ける（スマホは 2 行）
    <Container className="pt-40 pb-8 md:pt-12">
      <FactionVotes session={session} sessions={sessions} />
    </Container>
  );
}
