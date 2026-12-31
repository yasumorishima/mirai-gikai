import { getAllCouncilSessions } from "@/features/council-sessions/server/loaders/get-all-council-sessions";
import { retrySoon } from "@/lib/refresh-at-midnight";
import { HeaderClient } from "./header-client";

export async function Header() {
  // メニューの定例会の一覧が読めなくても、ヘッダーは出す（ページ全体を止めない）
  const sessions = await getAllCouncilSessions().catch(async (e) => {
    console.error("Failed to load council sessions for header:", e);
    await retrySoon();
    return [];
  });
  return <HeaderClient sessions={sessions} />;
}
