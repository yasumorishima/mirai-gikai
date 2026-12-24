"use client";

import dynamic from "next/dynamic";
import type { DifficultyLevelEnum } from "@/features/bill-difficulty/shared/types";

// AI チャットの部品は大きい（圧縮して 370KB ほど）ので、使うときだけ読み込む
const ChatButton = dynamic(() =>
  import("./chat-button").then((m) => m.ChatButton)
);

interface HomeChatClientProps {
  currentDifficulty: DifficultyLevelEnum;
  bills: Array<{
    name: string;
    summary?: string;
    tags?: string[];
    isFeatured?: boolean;
  }>;
}

/**
 * トップページ用のチャット機能を提供するコンポーネント
 */
export function HomeChatClient({
  currentDifficulty,
  bills,
}: HomeChatClientProps) {
  return (
    <ChatButton
      difficultyLevel={currentDifficulty}
      pageContext={{
        type: "home",
        bills,
      }}
    />
  );
}
