import type { BreadcrumbItem } from "@/components/ui/breadcrumb";
import { withWesternYear } from "@/features/council-sessions/shared/utils/group-sessions-by-year";
import { routes } from "@/lib/routes";
import type { CouncilSession } from "../types";

type SessionLike = Pick<CouncilSession, "name" | "slug">;

/**
 * パンくず（今いる場所）の並びを作る。
 * - 定例会の議案一覧：トップ › 定例会
 * - 議案のページ：トップ › 定例会 › この議案（定例会が分からなければ定例会を省く）
 * 最後の項目は今のページなのでリンクにしない。
 */
export function buildSessionBreadcrumb(
  session: SessionLike | null,
  page: "session" | "bill",
  /** 議案の呼び方（請願のページなら「請願」） */
  noun = "議案"
): BreadcrumbItem[] {
  const items: BreadcrumbItem[] = [{ label: "トップ", href: routes.home() }];
  if (session) {
    items.push(
      page === "bill" && session.slug
        ? {
            label: withWesternYear(session.name),
            href: routes.sessionBills(session.slug),
          }
        : { label: withWesternYear(session.name) }
    );
  }
  if (page === "bill") {
    items.push({ label: `この${noun}` });
  }
  return items;
}
