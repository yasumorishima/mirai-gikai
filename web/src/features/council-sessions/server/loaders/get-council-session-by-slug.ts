import { createAdminClient } from "@mirai-gikai/supabase";
import { unstable_cache } from "next/cache";
import { CACHE_TAGS, DATA_CACHE_SECONDS } from "@/lib/cache-tags";
import type { CouncilSession } from "../../shared/types";

/**
 * slugで定例会を取得
 */
export async function getCouncilSessionBySlug(
  slug: string
): Promise<CouncilSession | null> {
  return _getCachedCouncilSessionBySlug(slug);
}

const _getCachedCouncilSessionBySlug = unstable_cache(
  async (slug: string): Promise<CouncilSession | null> => {
    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from("council_sessions")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();

    if (error) {
      throw new Error(
        `Failed to fetch council session by slug: ${error.message}`
      );
    }

    return data;
  },
  ["council-session-by-slug"],
  {
    revalidate: DATA_CACHE_SECONDS,
    tags: [CACHE_TAGS.COUNCIL_SESSIONS],
  }
);
