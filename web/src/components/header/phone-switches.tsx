"use client";

import { DifficultySelector } from "@/features/bill-difficulty/client/components/difficulty-selector";
import type { DifficultyLevelEnum } from "@/features/bill-difficulty/shared/types";
import { ColorSchemeToggle } from "@/lib/color-scheme/color-scheme-toggle";
import { RubyToggle } from "@/lib/rubyful";

/**
 * スマホの幅で出す「ふりがな・詳しく・暗く」の並び。
 * ふだんはヘッダーの 2 行目、トップでは本文の中に置く（トップは上の帯を 1 行にする）。
 *
 * lang は、本文の中に置いたときに、ふりがなの対象から外すため
 * （ふりがなが付いた文字は React が書き換えられず、知らせの文を変えるときにページが落ちる）。
 *
 * 3 つが横に並びきらないとき（360px 未満、
 * 文字を「大きく」していると 408px 未満）は、名前の下にスイッチを置いて
 * 幅を詰める（2 段になるぶん、行も高くする）。メニューの中に隠すと、スイッチが消えたように見える
 *
 * ブラウザの字を大きくしている（big-text）ときは折り返すので、高さを決めない（! は「大きく」の高さに勝つため）
 *
 * chips は、名前だけの小さなボタンの形（入っていると青く塗る）。トップで、1 段に収めるために使う
 */
export function PhoneSwitches({
  difficultyLevel,
  className = "",
  chips = false,
}: {
  difficultyLevel: DifficultyLevelEnum;
  className?: string;
  chips?: boolean;
}) {
  return (
    <div
      lang="ja"
      className={`${
        chips
          ? "switch-chips flex flex-wrap items-center gap-1.5"
          : "flex flex-wrap items-center gap-x-4 min-h-12 max-[360px]:h-14 max-[360px]:*:flex-col max-[360px]:*:gap-0.5 large-font:max-[408px]:h-14 large-font:max-[408px]:*:flex-col large-font:max-[408px]:*:gap-0.5 big-text:h-auto! big-text:flex-wrap big-text:gap-x-2 big-text:gap-y-2 big-text:py-2 big-text:*:flex-col big-text:*:gap-0.5"
      } noscript:hidden ${className}`}
    >
      <RubyToggle compact />
      <DifficultySelector currentLevel={difficultyLevel} />
      <ColorSchemeToggle />
    </div>
  );
}
