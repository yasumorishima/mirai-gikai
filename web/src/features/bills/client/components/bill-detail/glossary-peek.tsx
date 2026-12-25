"use client";

import { ArrowDown, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { glossaryEntryOf } from "../../utils/glossary-entry";

type Peek = { term: string; text: string; href: string };

/**
 * 本文の言葉（点線の下線）を押すと、読んでいる所を動かさずに画面の下に説明を出す。
 * JavaScript が動かないときは、リンクのまま「ことばの説明」の欄へ移る。
 */
export function GlossaryPeek() {
  const [peek, setPeek] = useState<Peek | null>(null);
  const card = useRef<HTMLDivElement>(null);
  /** 開いたときに押した言葉の id（ふりがなが付くと要素が作り直されるので、id で覚える） */
  const from = useRef<string>("");

  const close = useCallback((returnFocus: boolean) => {
    setPeek(null);
    if (returnFocus) {
      document.getElementById(from.current)?.focus({ preventScroll: true });
    }
  }, []);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLAnchorElement>(
        "a.glossary-term-link"
      );
      if (!link) {
        // 外を押したら閉じる
        if (!card.current?.contains(event.target)) setPeek(null);
        return;
      }
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      const item = document.getElementById(link.hash.slice(1));
      const entry = item && glossaryEntryOf(item);
      if (!entry) return;
      event.preventDefault();
      from.current = link.id;
      setPeek({ ...entry, href: link.hash });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  useEffect(() => {
    if (!peek) return;
    card.current?.focus({ preventScroll: true });
    // 押した言葉が説明に隠れるときだけ、見える所まで上げる
    const word = document.getElementById(from.current);
    const hidden =
      (word?.getBoundingClientRect().bottom ?? 0) -
      (card.current?.getBoundingClientRect().top ?? 0);
    if (word && hidden > 0) window.scrollBy({ top: hidden + 16 });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close(true);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [peek, close]);

  if (!peek) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-50 flex justify-center px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] print:hidden">
      <div
        // 言葉が変わったら作り直す（ふりがなが付いた文字は React が書き換えられない）
        key={peek.term}
        ref={card}
        role="dialog"
        aria-label={`${peek.term}の説明`}
        tabIndex={-1}
        className="flex max-h-[60dvh] w-full max-w-xl flex-col gap-2 overflow-y-auto rounded-2xl border-2 border-primary-accent bg-white p-4 text-mirai-text shadow-lg outline-hidden"
      >
        <div className="flex items-start justify-between gap-3">
          <p className="pt-2 text-lg font-bold">{peek.term}</p>
          <Button
            variant="outline"
            className="min-h-11 shrink-0"
            onClick={() => close(true)}
          >
            <X className="size-4" aria-hidden />
            <span>閉じる</span>
          </Button>
        </div>
        <p className="leading-relaxed">{peek.text}</p>
        <a
          href={peek.href}
          onClick={() => close(false)}
          className="inline-flex min-h-11 items-center gap-1 self-start text-sm font-bold text-primary-accent underline underline-offset-4"
        >
          <span>ことばの説明の欄へ移る</span>
          <ArrowDown className="size-4 shrink-0" aria-hidden />
        </a>
      </div>
    </div>
  );
}
