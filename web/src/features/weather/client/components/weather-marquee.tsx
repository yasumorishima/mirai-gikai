"use client";

import { Pause, Play } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

const PAUSED_STORAGE_KEY = "weather-marquee-paused";

/**
 * 天気の帯を横に流す。動く文字が苦手な人のために「止める」を置き、
 * 止めたことは覚えておく（次に開いたときも止まったまま）。
 * 端末で「視差効果を減らす」を選んでいる人には、はじめから流さない（globals.css）。
 * 中身は目で見る用。画面読み上げには、外側の文（sr-only）を読ませる
 */
export function WeatherMarquee({ children }: { children: ReactNode }) {
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      setPaused(localStorage.getItem(PAUSED_STORAGE_KEY) === "1");
    } catch {
      // 読めなければ流す
    }
    setReady(true);
  }, []);

  const toggle = () => {
    const next = !paused;
    setPaused(next);
    try {
      if (next) localStorage.setItem(PAUSED_STORAGE_KEY, "1");
      else localStorage.removeItem(PAUSED_STORAGE_KEY);
    } catch {
      // 覚えられなくても、開いている間は止まる
    }
  };

  return (
    <div className="flex min-w-0 flex-1 items-center gap-2 text-base md:text-lg">
      <div className="min-w-0 flex-1 overflow-hidden" aria-hidden>
        {paused ? (
          // 止めたら、途中で切れないように 1 行ずつ並べて全部見せる
          <div className="flex flex-col items-start gap-1 py-2">{children}</div>
        ) : (
          // 同じ中身を 2 つ並べて、半分ずらしたら最初に戻る（切れ目なく回る）
          <div
            className="weather-marquee-track py-1.5"
            // 止めたかどうか読むまでは動かさない（止めた人に一瞬でも動いて見せない）
            data-still={ready ? undefined : ""}
          >
            <div className="weather-marquee-copy">{children}</div>
            <div className="weather-marquee-copy">{children}</div>
          </div>
        )}
      </div>
      {ready && (
        <Button
          variant="outline"
          size="sm"
          onClick={toggle}
          // 帯の白い字を受け継がない（白い地のボタンで字が消えないように）
          className="shrink-0 text-mirai-text motion-reduce:hidden"
        >
          {paused ? (
            <Play className="size-4" aria-hidden />
          ) : (
            <Pause className="size-4" aria-hidden />
          )}
          {paused ? "流す" : "止める"}
        </Button>
      )}
    </div>
  );
}
