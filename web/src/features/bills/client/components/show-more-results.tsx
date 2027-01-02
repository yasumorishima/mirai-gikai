"use client";

import { ChevronDown } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { type ReactNode, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { PRESS_CLASS } from "@/components/press-style";
import { Button } from "@/components/ui/button";

/**
 * 探した結果の続き。はじめは隠し、ボタンを押すとその場で出す（印刷では出す）。
 * 開いたことは住所の ?all=1 に書く（議案のページから戻ったときに、同じ所から読めるように）
 */
export function ShowMoreResults({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  const [opened, setOpened] = useState(useSearchParams().get("all") === "1");
  const restRef = useRef<HTMLDivElement>(null);

  const open = () => {
    flushSync(() => setOpened(true));
    // ボタンは消えるので、キーボードと読み上げの位置を、続きの初めの議案へ移す
    // （「説明の本文にだけ出てくる議案」の見出しから始まるときは、その見出しへ）
    restRef.current
      ?.querySelector<HTMLElement>("h2[tabindex], a")
      ?.focus({ preventScroll: true });
    const url = new URL(window.location.href);
    url.searchParams.set("all", "1");
    // # が付いていると、戻ったときに一覧の先頭へ飛ぶ
    url.hash = "";
    window.history.replaceState(null, "", url);
  };

  return (
    <>
      {!opened && (
        <Button
          variant="outline"
          onClick={open}
          className={`h-auto min-h-14 w-full rounded-xl px-4 py-3 text-base font-bold whitespace-normal print:hidden ${PRESS_CLASS}`}
        >
          <span>{label}</span>
          <ChevronDown aria-hidden className="size-5 shrink-0" />
        </Button>
      )}
      <div
        ref={restRef}
        className={`flex-col gap-4 ${opened ? "flex" : "hidden print:flex noscript:flex"}`}
      >
        {children}
      </div>
    </>
  );
}
