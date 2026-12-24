"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { activeSectionId } from "../../shared/utils/active-section";

/** globals.css の wide: と同じ幅（目次が本文の横にあって、いつも見えているとき） */
export const WIDE_QUERY = "(width >= 1240px) and (width >= 77.5em)";

/** 見出しがこの高さまで来たら「読んでいる」とみなす（目次を押して止まる所に、少し足す） */
function readingLine() {
  const stop = getComputedStyle(document.documentElement).scrollPaddingTop;
  return (Number.parseFloat(stop) || 0) + 34;
}

/**
 * いま読んでいる見出しの id。目次が横にある広い画面だけで数える（狭い画面では null）。
 * 目次を押したときは、押した見出しを選んだままにする（下の方の欄は、
 * ページの終わりに当たって上まで来ないことがあるため）。自分で送るか、「戻る」などでそこから動いたら数え直す。
 */
export function useActiveSection(ids: readonly string[]) {
  const [active, setActive] = useState<string | null>(null);
  const pressed = useRef<{ id: string; y?: number } | null>(null);
  const key = ids.join("\n");

  useEffect(() => {
    const wide = window.matchMedia(WIDE_QUERY);
    const sectionIds = key.split("\n");
    let frame = 0;

    const update = () => {
      frame = 0;
      if (!wide.matches) {
        setActive(null);
        return;
      }
      const held = pressed.current;
      if (held) {
        if (held.y === undefined || Math.abs(window.scrollY - held.y) < 2) {
          setActive(held.id);
          return;
        }
        pressed.current = null;
      }
      const tops = sectionIds.flatMap((id) => {
        const el = document.getElementById(id);
        return el ? [{ id, top: el.getBoundingClientRect().top }] : [];
      });
      const { scrollHeight } = document.documentElement;
      const atBottom =
        window.scrollY > 0 &&
        window.innerHeight + window.scrollY >= scrollHeight - 2;
      setActive(activeSectionId(tops, readingLine(), atBottom));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const release = () => {
      pressed.current = null;
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    // 自分でページを送り始めたら、押した見出しを忘れる
    const releaseEvents = ["wheel", "touchmove", "keydown", "pointerdown"];
    for (const name of releaseEvents) {
      window.addEventListener(name, release, { passive: true });
    }
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      for (const name of releaseEvents) {
        window.removeEventListener(name, release);
      }
    };
  }, [key]);

  const press = useCallback((id: string) => {
    const held: { id: string; y?: number } = { id };
    pressed.current = held;
    // 押した先へ動いたあとの位置を覚える
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        held.y = window.scrollY;
      })
    );
    if (window.matchMedia(WIDE_QUERY).matches) setActive(id);
  }, []);

  return { active, press };
}
