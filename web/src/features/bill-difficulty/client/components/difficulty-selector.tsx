"use client";

import type { Route } from "next";
import { useRouter } from "next/navigation";
import type { CSSProperties } from "react";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { Switch } from "@/components/ui/switch";
import { setDifficultyLevel } from "../../server/actions/set-difficulty-level";
import type { DifficultyLevelEnum } from "../../shared/types";

interface DifficultySelectorProps {
  currentLevel: DifficultyLevelEnum;
  label?: string;
  labelStyle?: CSSProperties;
  scrollToTop?: boolean;
}

// 切り替わる文章（data-difficulty-content を付けた所）を、薄く→ふちを光らせる
const CHANGING_ATTR = "data-difficulty-changing";
const CHANGED_ATTR = "data-difficulty-changed";
const HIGHLIGHT_MS = 2200;

export function DifficultySelector({
  currentLevel,
  label,
  labelStyle,
  scrollToTop,
}: DifficultySelectorProps) {
  const router = useRouter();
  const [selectedLevel, setSelectedLevel] =
    useState<DifficultyLevelEnum>(currentLevel);
  const uniqueId = useId();
  const [isSaving, setIsSaving] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [notice, setNotice] = useState<string | null>(null);
  const waitingForRefresh = useRef(false);

  // 切り替えの途中でほかのページへ移っても、薄いまま・光ったままにしない
  useEffect(() => {
    return () => {
      document.documentElement.removeAttribute(CHANGING_ATTR);
      document.documentElement.removeAttribute(CHANGED_ATTR);
    };
  }, []);

  // ほかの場所のスイッチで切り替わったときも揃える
  useEffect(() => {
    setSelectedLevel(currentLevel);
  }, [currentLevel]);

  // 新しい文章が届いたら、変わった所を光らせて知らせる
  useEffect(() => {
    if (isPending || !waitingForRefresh.current) return;
    waitingForRefresh.current = false;
    const root = document.documentElement;
    root.removeAttribute(CHANGING_ATTR);
    root.setAttribute(CHANGED_ATTR, "true");
    const timer = window.setTimeout(() => {
      root.removeAttribute(CHANGED_ATTR);
      setNotice(null);
    }, HIGHLIGHT_MS);
    return () => window.clearTimeout(timer);
  }, [isPending]);

  const handleToggle = async (checked: boolean) => {
    const newLevel: DifficultyLevelEnum = checked ? "hard" : "normal";
    const root = document.documentElement;
    setIsSaving(true);
    setSelectedLevel(newLevel);
    root.removeAttribute(CHANGED_ATTR);
    root.setAttribute(CHANGING_ATTR, "true");

    try {
      await setDifficultyLevel(newLevel);
      setNotice(
        newLevel === "hard"
          ? "説明を詳しくしました。光っている所が変わりました"
          : "説明をやさしくしました。光っている所が変わりました"
      );
      if (scrollToTop) {
        window.scrollTo(0, 0);
      }
      waitingForRefresh.current = true;

      // ページを読み直さず、文章だけ入れ替える（画面が上に飛ばない）
      const url = new URL(window.location.href);
      if (url.searchParams.get("difficulty") !== null) {
        url.searchParams.delete("difficulty");
        startTransition(() => {
          router.replace(`${url.pathname}${url.search}${url.hash}` as Route, {
            scroll: false,
          });
        });
      } else {
        startTransition(() => {
          router.refresh();
        });
      }
    } catch (error) {
      console.error("Failed to update difficulty level:", error);
      root.removeAttribute(CHANGING_ATTR);
      setSelectedLevel(currentLevel);
      setNotice(null);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <span className="text-sm font-bold" style={labelStyle}>
        {label != null ? (
          label
        ) : (
          <span>
            <span className="hidden md:inline-block">説明をもっと</span>詳しく
          </span>
        )}
      </span>
      <Switch
        id={`${uniqueId}-difficulty-toggle`}
        checked={selectedLevel === "hard"}
        onCheckedChange={handleToggle}
        disabled={isSaving || isPending}
        aria-label="説明をもっと詳しく"
      />
      {/* 何が起きたかを文字でも出す（読み上げにも届く） */}
      <div
        role="status"
        aria-live="polite"
        className={
          notice
            ? "fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-black px-5 py-3 text-base font-bold text-white shadow-lg"
            : "sr-only"
        }
      >
        {notice}
      </div>
    </div>
  );
}
