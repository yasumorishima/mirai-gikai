import type { DifficultyLevelEnum } from "../types/index";

/**
 * 「詳しく」を切り替えたときに出す知らせの文。
 * 語の途中で折り返さないよう、文ごとに 1 行ずつ出す。
 * hasContent は、いまのページに詳しさで変わる文（議案の説明）があるか。
 * 無いページ（日程など）では、議案のページで変わることを知らせる。
 */
export function getDifficultyNoticeLines(
  level: DifficultyLevelEnum,
  hasContent = true
): string[] {
  const hard = level === "hard";
  if (!hasContent) {
    return [
      hard ? "説明を詳しくします。" : "説明をやさしくします。",
      "議案のページで変わります。",
    ];
  }
  return [
    hard ? "説明を詳しくしました。" : "説明をやさしくしました。",
    "変わった所を光らせました。",
  ];
}

/** 画面の下の知らせを 1 枚だけにするため、ほかの知らせが出たことを伝える */
export const NOTICE_EVENT = "difficulty-notice-shown";

/** 電波が切れたなどで、切り替えが届かなかったとき */
export const DIFFICULTY_FAILED_LINES: readonly string[] = [
  "切り替えられませんでした。",
  "電波を確かめて、もう一度押してください。",
];
