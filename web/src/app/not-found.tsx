import type { Metadata } from "next";
import { NotFoundNotice } from "@/components/notice/not-found-notice";
import { siteConfig } from "@/config/site.config";

export const metadata: Metadata = {
  title: `ページを開けませんでした | ${siteConfig.siteName}`,
  robots: { index: false },
};

/**
 * どの画面にも当たらない URL のとき。ヘッダーの付いた枠（(main) のレイアウト）の外なので、
 * 画面読み上げで本文の場所が分かるよう、ここで main で包む
 */
export default function NotFound() {
  return (
    <main className="min-h-dvh bg-mirai-surface">
      <NotFoundNotice />
    </main>
  );
}
