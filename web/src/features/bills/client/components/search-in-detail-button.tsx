"use client";

import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { setDifficultyLevel } from "@/features/bill-difficulty/server/actions/set-difficulty-level";
import { expectNewResults } from "./filter-link";

/** 「詳しく」に切り替えて、同じ言葉で探し直すボタン */
export function SearchInDetailButton({ count }: { count: number }) {
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const [isPending, startTransition] = useTransition();
  const isBusy = isSaving || isPending;
  const search = async () => {
    if (isBusy) return;
    setIsSaving(true);
    setHasFailed(false);
    try {
      await setDifficultyLevel("hard");
      expectNewResults();
      const url = new URL(window.location.href);
      // 住所に difficulty が付いていると、読み直しのたびにそちらへ戻るので外す
      const isFixed = url.searchParams.has("difficulty");
      url.searchParams.delete("difficulty");
      startTransition(() => {
        if (isFixed) {
          router.replace(`${url.pathname}${url.search}` as Route, {
            scroll: false,
          });
        } else {
          router.refresh();
        }
      });
    } catch (e) {
      console.error("Failed to switch to the detailed text:", e);
      setHasFailed(true);
    } finally {
      setIsSaving(false);
    }
  };
  return (
    <div className="flex flex-col items-start gap-2">
      {/* disabled にすると、押した人のキーボードの位置が消える */}
      <Button
        variant="outline"
        onClick={search}
        aria-disabled={isBusy}
        className="h-auto min-h-11 whitespace-normal text-left aria-disabled:opacity-50"
      >
        <span>{`「詳しく」にして、${count.toLocaleString()}件を見る`}</span>
      </Button>
      <div role="status" className="text-sm font-bold text-mirai-text">
        {hasFailed && "切り替えられませんでした。もう一度押してください。"}
      </div>
    </div>
  );
}
