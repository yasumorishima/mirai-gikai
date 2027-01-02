"use client";

import { X } from "lucide-react";
import type { Route } from "next";
import { usePathname, useRouter } from "next/navigation";
import type { CSSProperties } from "react";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { SwitchLabel } from "@/components/ui/switch-label";
import { useDismissOnScroll } from "@/hooks/use-dismiss-on-scroll";
import { setDifficultyLevel } from "../../server/actions/set-difficulty-level";
import type { DifficultyLevelEnum } from "../../shared/types";
import {
  DIFFICULTY_FAILED_LINES,
  getDifficultyNoticeLines,
} from "../../shared/utils/difficulty-notice";
import { EARLY_LEVEL_ATTR } from "../../shared/utils/early-level";
import { DIFFICULTY_SAVED_EVENT } from "../hooks/use-difficulty-level";
import {
  type ReadingPosition,
  readReadingPosition,
  restoreReadingPosition,
} from "../utils/reading-position";

interface DifficultySelectorProps {
  currentLevel: DifficultyLevelEnum;
  label?: string;
  labelStyle?: CSSProperties;
  scrollToTop?: boolean;
}

// 切り替わる文章（data-difficulty-content を付けた所）を、薄く→ふちを光らせる
const CHANGING_ATTR = "data-difficulty-changing";
const CHANGED_ATTR = "data-difficulty-changed";
// 知らせを読み終わる前に消えないよう長めに出す（光る時間は globals.css の
// difficulty-changed と同じ）。× を押すか、スクロールして本文を読み始めたら
// 知らせだけ先に閉じる（本文に重なったまま残らないように。光るのは続ける）
const HIGHLIGHT_MS = 8000;
// 同じ画面にスイッチが複数ある（ヘッダー・議案の説明カードなど）。
// どれかで切り替えたら、ほかのスイッチの知らせは閉じて 1 枚だけにする
const NOTICE_EVENT = "difficulty-notice-shown";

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
  const [notice, setNotice] = useState<readonly string[] | null>(null);
  const waitingForRefresh = useRef(false);
  const readingPosition = useRef<ReadingPosition | null>(null);
  // 押したときにスイッチにいたら、そのときのページ（いなければ null）
  const focusedOn = useRef<string | null>(null);
  const noticeTimer = useRef<number | null>(null);
  const switchRef = useRef<HTMLButtonElement>(null);
  const noticeRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const lastPathname = useRef(pathname);

  const clearNoticeTimer = useCallback(() => {
    if (noticeTimer.current !== null) {
      window.clearTimeout(noticeTimer.current);
      noticeTimer.current = null;
    }
  }, []);

  const dismissNotice = useCallback(() => {
    clearNoticeTimer();
    document.documentElement.removeAttribute(CHANGED_ATTR);
    setNotice(null);
  }, [clearNoticeTimer]);

  // 文章の入れ替えが終わってから見張る（入れ替えでページの高さが変わっても閉じない）
  useDismissOnScroll(notice !== null && !isPending, () => {
    // × にいた人の居場所が消えないよう、スイッチに戻す
    if (noticeRef.current?.contains(document.activeElement)) {
      switchRef.current?.focus({ preventScroll: true });
    }
    setNotice(null);
  });

  // 切り替えの途中でほかのページへ移っても、薄いまま・光ったままにしない
  useEffect(() => {
    return () => {
      clearNoticeTimer();
      document.documentElement.removeAttribute(CHANGING_ATTR);
      document.documentElement.removeAttribute(CHANGED_ATTR);
    };
  }, [clearNoticeTimer]);

  // ヘッダーのスイッチはページを移っても残るので、移ったら知らせと光を消す
  // （次のページでは何も変わっていない）
  useEffect(() => {
    if (lastPathname.current === pathname) return;
    lastPathname.current = pathname;
    waitingForRefresh.current = false;
    dismissNotice();
  }, [pathname, dismissNotice]);

  // ほかのスイッチで切り替えたら、こちらの知らせは閉じる（光はそちらに任せる）
  useEffect(() => {
    const onOtherNotice = (event: Event) => {
      if ((event as CustomEvent<string>).detail === uniqueId) return;
      clearNoticeTimer();
      waitingForRefresh.current = false;
      setNotice(null);
    };
    window.addEventListener(NOTICE_EVENT, onOtherNotice);
    return () => window.removeEventListener(NOTICE_EVENT, onOtherNotice);
  }, [uniqueId, clearNoticeTimer]);

  // ほかの場所のスイッチで切り替わったときも揃える
  useEffect(() => {
    setSelectedLevel(currentLevel);
  }, [currentLevel]);

  // スイッチが本当に「入」になったら、描く前の見た目の印は要らない
  useEffect(() => {
    if (selectedLevel === "hard") {
      document.documentElement.removeAttribute(EARLY_LEVEL_ATTR);
    }
  }, [selectedLevel]);

  // 切り替えの間はスイッチが押せなくなり、キーボードの位置が外れる。終わったら戻す
  // （そのあいだに、ほかの所へ移っていたら動かさない）
  useEffect(() => {
    if (isSaving || isPending || focusedOn.current === null) return;
    const samePage = focusedOn.current === pathname;
    focusedOn.current = null;
    if (samePage && document.activeElement === document.body) {
      switchRef.current?.focus({ preventScroll: true });
    }
  }, [isSaving, isPending, pathname]);

  // 新しい文章に入れ替わったら、描く前に、読んでいた所を同じ高さに戻す
  useLayoutEffect(() => {
    if (isPending || !readingPosition.current) return;
    const position = readingPosition.current;
    readingPosition.current = null;
    if (waitingForRefresh.current) restoreReadingPosition(position);
  }, [isPending]);

  // 新しい文章が届いたら、変わった所を光らせて知らせる
  useEffect(() => {
    if (isPending || !waitingForRefresh.current) return;
    waitingForRefresh.current = false;
    const root = document.documentElement;
    root.removeAttribute(CHANGING_ATTR);
    root.setAttribute(CHANGED_ATTR, "true");
    clearNoticeTimer();
    noticeTimer.current = window.setTimeout(dismissNotice, HIGHLIGHT_MS);
  }, [isPending, dismissNotice, clearNoticeTimer]);

  const handleToggle = async (checked: boolean) => {
    const newLevel: DifficultyLevelEnum = checked ? "hard" : "normal";
    focusedOn.current =
      document.activeElement === switchRef.current ? pathname : null;
    const root = document.documentElement;
    clearNoticeTimer();
    window.dispatchEvent(new CustomEvent(NOTICE_EVENT, { detail: uniqueId }));
    setIsSaving(true);
    setSelectedLevel(newLevel);
    root.removeAttribute(CHANGED_ATTR);
    root.removeAttribute(EARLY_LEVEL_ATTR);
    root.setAttribute(CHANGING_ATTR, "true");

    try {
      await setDifficultyLevel(newLevel);
      // 電波が無いまま読み直すと、読んでいたページがブラウザのエラーの画面に替わる
      if (!navigator.onLine) throw new Error("offline");
      window.dispatchEvent(new Event(DIFFICULTY_SAVED_EVENT));
      setNotice(
        getDifficultyNoticeLines(
          newLevel,
          document.querySelector("[data-difficulty-content]") !== null
        )
      );
      if (scrollToTop) {
        window.scrollTo(0, 0);
      }
      readingPosition.current = scrollToTop
        ? null
        : readReadingPosition(switchRef.current);
      waitingForRefresh.current = true;

      // ページを読み直さず、文章だけ入れ替える（画面が上に飛ばない）
      const url = new URL(window.location.href);
      // 「ことばの説明」の番号は詳しさごとに違うので、切り替えたら外す
      if (url.hash.startsWith("#term-")) {
        url.hash = "";
        window.history.replaceState(window.history.state, "", url);
      }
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
      setSelectedLevel(checked ? "normal" : "hard");
      setNotice(DIFFICULTY_FAILED_LINES);
      noticeTimer.current = window.setTimeout(dismissNotice, HIGHLIGHT_MS);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <SwitchLabel htmlFor={`${uniqueId}-difficulty-toggle`}>
        <span
          className="whitespace-nowrap text-sm font-bold"
          style={labelStyle}
        >
          {label != null ? (
            label
          ) : (
            <span>
              {/* 文字を大きくしているときは、広い画面になるまで短く出す（ヘッダーに入りきらない） */}
              <span className="hidden md:inline large-font:max-pc:hidden">
                説明をもっと
              </span>
              詳しく
            </span>
          )}
        </span>
        <Switch
          ref={switchRef}
          id={`${uniqueId}-difficulty-toggle`}
          checked={selectedLevel === "hard"}
          onCheckedChange={handleToggle}
          disabled={isSaving || isPending}
          aria-label="説明をもっと詳しく"
          // 動き始める前に、early-press.ts が aria-checked を合わせることがある
          suppressHydrationWarning
        />
      </SwitchLabel>
      {/* 何が起きたかを文字でも出す（読み上げにも届く）。文ごとに改行する。
          p や span にしないのは、ふりがなの対象から外すため（議案の本文の中に出たとき、
          ふりがなが付いた文字を React が書き換えようとして、ページが落ちる） */}
      <div
        ref={noticeRef}
        className={
          notice
            ? "fixed bottom-6 left-1/2 z-[60] flex w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-1 rounded-2xl bg-black py-3 pr-1 pl-4 text-base leading-relaxed font-bold text-white shadow-lg"
            : "sr-only"
        }
      >
        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="[word-break:auto-phrase]"
        >
          {notice?.map((line) => (
            <div key={line}>{line}</div>
          ))}
        </div>
        {notice && (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              dismissNotice();
              // 閉じるボタンが消えるので、押した人の居場所をスイッチに戻す
              switchRef.current?.focus();
            }}
            aria-label="お知らせを閉じる"
            className="size-11 text-white hover:bg-white/20 hover:text-white"
          >
            <X className="size-5" />
          </Button>
        )}
      </div>
    </div>
  );
}
