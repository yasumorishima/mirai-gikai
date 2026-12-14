import type { DifficultyLevelEnum } from "../types/index";

/**
 * 「詳しく」を切り替えたときに出す知らせの文。
 * 語の途中で折り返さないよう、文ごとに 1 行ずつ出す。
 */
export function getDifficultyNoticeLines(level: DifficultyLevelEnum): string[] {
  return [
    level === "hard" ? "説明を詳しくしました。" : "説明をやさしくしました。",
    "変わった所を光らせました。",
  ];
}
