"use client";

import { Pause, Play } from "lucide-react";
import { type ReactNode, useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/button";

const PAUSED_STORAGE_KEY = "weather-marquee-paused";

type WeatherBandProps = {
  /** 画面読み上げ用の 1 つの文（流れているときに読ませる） */
  sentence: string;
  /** 流れる帯の中身（目で見る用） */
  ticker: ReactNode;
  /** 止めたときに出す、見やすい並び */
  detail: ReactNode;
};

/**
 * 天気の帯。いつもは横に流し、「止める」を押すと帯を止めて、
 * 日ごとのカードとこれからの時間ごとを見やすく出す。止めたことは覚えておく。
 * 流れる帯と止めたときの並びは両方ともサーバーで描いておき、どちらを見せるかは
 * globals.css が data-paused と「視差効果を減らす」の設定で決める
 * （JS を待たずに出し分けるので、動きを減らす設定の人の画面がずれない）
 */
export function WeatherBand({ sentence, ticker, detail }: WeatherBandProps) {
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);
  const detailId = useId();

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
    <div
      className="weather-band mb-4 print:hidden"
      data-paused={paused ? "" : undefined}
    >
      <div className="flex min-h-12 items-center gap-2 border-t-2 border-mirai-ticker-line bg-mirai-ticker pr-2 pl-4 text-base text-mirai-on-ticker sm:pl-6 md:text-lg">
        <h2 className="weather-band-title min-w-0 flex-1 py-1.5 font-bold">
          横浜駅のあたりの天気
        </h2>
        <div className="weather-band-running min-w-0 flex-1">
          <p className="sr-only">{sentence}</p>
          <div className="overflow-hidden" aria-hidden>
            {/* 同じ中身を 2 つ並べて、半分ずらしたら最初に戻る（切れ目なく回る） */}
            <div
              className="weather-marquee-track py-1.5"
              // 止めたかどうか読むまでは動かさない（止めた人に一瞬でも動いて見せない）
              data-still={ready ? undefined : ""}
            >
              <div className="weather-marquee-copy">{ticker}</div>
              <div className="weather-marquee-copy">{ticker}</div>
            </div>
          </div>
        </div>
        {ready && (
          <Button
            variant="outline"
            size="sm"
            onClick={toggle}
            aria-expanded={paused}
            aria-controls={detailId}
            // 帯の白い字を受け継がない（白い地のボタンで字が消えないように）。
            // 動きを減らす設定の人には、はじめから止めた並びを出すのでボタンは要らない
            className="shrink-0 text-mirai-text motion-reduce:hidden"
          >
            {paused ? (
              <Play className="size-4" aria-hidden />
            ) : (
              <Pause className="size-4" aria-hidden />
            )}
            {paused ? "流す" : "止めて詳しく見る"}
          </Button>
        )}
      </div>
      <div id={detailId} className="weather-band-detail pt-3">
        {detail}
      </div>
    </div>
  );
}
