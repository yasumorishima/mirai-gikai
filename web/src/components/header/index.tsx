import { getDifficultyLevel } from "@/features/bill-difficulty/server/loaders/get-difficulty-level";
import { getAllCouncilSessions } from "@/features/council-sessions/server/loaders/get-all-council-sessions";
import { HeaderClient } from "./header-client";

export async function Header() {
  const [difficultyLevel, sessions] = await Promise.all([
    getDifficultyLevel(),
    // メニューの定例会の一覧が読めなくても、ヘッダーは出す（ページ全体を止めない）
    getAllCouncilSessions().catch((e) => {
      console.error("Failed to load council sessions for header:", e);
      return [];
    }),
  ]);
  return <HeaderClient difficultyLevel={difficultyLevel} sessions={sessions} />;
}
