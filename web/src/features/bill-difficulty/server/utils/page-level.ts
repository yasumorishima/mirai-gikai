import { cache } from "react";
import type { DifficultyLevelEnum } from "../../shared/types";

// ためるページは cookie を読めないので、詳しさをページ（URL の別）で決めて、この入れ物に置く。
// 入れ物は 1 回の描画ごとに別（react の cache）
const holder = cache((): { level: DifficultyLevelEnum | null } => ({
  level: null,
}));

export function fixPageLevel(level: DifficultyLevelEnum) {
  holder().level = level;
}

export function fixedPageLevel(): DifficultyLevelEnum | null {
  return holder().level;
}
