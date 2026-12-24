"use client";

import dynamic from "next/dynamic";
import type { ReactNode } from "react";
import { siteConfig } from "@/config/site.config";
import type { DifficultyLevelEnum } from "@/features/bill-difficulty/shared/types";
import type { BillWithContent } from "../../../shared/types";

// AI チャットの部品は大きい（圧縮して 370KB ほど）ので、使うときだけ読み込む
const BillDetailChat = dynamic(() =>
  import("./bill-detail-chat").then((m) => m.BillDetailChat)
);

interface BillDetailClientProps {
  bill: BillWithContent;
  currentDifficulty: DifficultyLevelEnum;
  hasInterviewConfig: boolean;
  children: ReactNode;
}

/**
 * 議案詳細のクライアントサイド機能を管理するコンポーネント
 *
 * 実装背景:
 * - テキスト選択からのAIチャット連携機能を提供
 * - Server Componentである BillDetailLayout から切り出すことで
 *   SSRを保持しつつクライアントサイド機能を実装
 */
export function BillDetailClient({
  children,
  ...chatProps
}: BillDetailClientProps) {
  if (!siteConfig.features.aiChat) {
    return <>{children}</>;
  }

  return <BillDetailChat {...chatProps}>{children}</BillDetailChat>;
}
