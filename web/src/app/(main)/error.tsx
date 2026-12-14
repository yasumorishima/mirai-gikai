"use client";

// 議案ページ以外（トップ・定例会の一覧・探す・問い合わせなど）で読み込みに失敗したときの案内。
// 議案ページは bills/[id]/error.tsx が受ける

import { useRouter } from "next/navigation";
import { startTransition, useEffect } from "react";
import { NoticeActions } from "@/components/notice/notice-actions";
import { PageNotice } from "@/components/notice/page-notice";

export default function MainError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const router = useRouter();

  useEffect(() => {
    console.error("Page error:", error);
  }, [error]);

  // サーバーから読み直してから、表示をやり直す
  const retry = () => {
    startTransition(() => {
      router.refresh();
      reset();
    });
  };

  return (
    <PageNotice
      title={["ページを", "読み込めませんでした"]}
      actions={<NoticeActions onRetry={retry} />}
    >
      <p>
        <span className="inline-block">通信がうまくいかなかったか、</span>
        <span className="inline-block">サイトを更新している</span>
        <span className="inline-block">途中かもしれません。</span>
      </p>
      <p>
        <span className="inline-block">少し時間をおいてから、</span>
        <span className="inline-block">もう一度開いてください。</span>
      </p>
    </PageNotice>
  );
}
