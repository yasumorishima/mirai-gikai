"use client";

import { ChevronDown, Pause, Play } from "lucide-react";
import { type ReactNode, useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/button";

type WeatherBandProps = {
  /** 画面読み上げ用の 1 つの文（流れているときに読ませる） */
  sentence: string;
  /** 流れる帯の中身（目で見る用） */
  ticker: ReactNode;
  /** 動きを減らす設定の人に、流す代わりに出す「いま」の 1 行 */
  now: ReactNode;
  /** 止めたときに出す、見やすい並び */
  detail: ReactNode;
};

/**
 * 天気の帯。いつもは横に流し、帯のどこか（右のボタンを含む）を押すと止めて、
 * 日ごとのカードと、押して選んだ日の 3 時間ごとを見やすく出す。
 * もう一度押すと畳んで、また流す。止めたことは覚えない
 * （サイトに入り直すと、いつも流れる帯・畳んだ状態から始める）。
 * 流れる帯と止めたときの並びは両方ともサーバーで描いておき、どちらを見せるかは
 * globals.css が data-paused と「視差効果を減らす」の設定で決める。
 * 動きを減らす設定の人には、流さずに「いま」の 1 行を出し、詳しい並びは同じように押して開く
 * （はじめから開いておくと、天気が届いたときに本文が画面の外まで押し下げられる）
 */
export function WeatherBand({
  sentence,
  ticker,
  now,
  detail,
}: WeatherBandProps) {
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);
  const detailId = useId();

  // ボタンは JS が動いてから出す（押しても何も起きないボタンを見せない）
  useEffect(() => {
    setReady(true);
  }, []);

  const toggle = () => setPaused((p) => !p);

  return (
    <div
      className="weather-band print:hidden noscript:hidden"
      data-paused={paused ? "" : undefined}
    >
      {/* 字を大きくしている狭い画面では、横に並べると流れる字が 1〜3 文字しか見えないので、ボタンを下の行に置く。
          min-h は、あとから出るボタンの分を空けておくため */}
      <div className="relative flex min-h-12 items-center gap-2 big-text:max-md:flex-col big-text:max-md:items-stretch big-text:max-md:gap-1 big-text:max-md:pb-2 big-text:max-md:min-h-[3.85rem] motion-reduce:big-text:max-md:min-h-[4.25rem] wide:rounded-xl bg-mirai-ticker mirai-on-dark pr-2 pl-4 text-base sm:pl-6 md:text-lg">
        <h2 className="weather-band-title min-w-0 flex-1 big-text:max-md:flex-none py-1.5 font-bold">
          横浜駅のあたりの天気
        </h2>
        <div className="weather-band-running min-w-0 flex-1 big-text:max-md:flex-none">
          <p className="sr-only">{sentence}</p>
          <div className="overflow-hidden" aria-hidden>
            {/* 同じ中身を 2 つ並べて、半分ずらしたら最初に戻る（切れ目なく回る） */}
            <div className="weather-marquee-track py-1.5">
              <div className="weather-marquee-copy">{ticker}</div>
              <div className="weather-marquee-copy">{ticker}</div>
            </div>
          </div>
        </div>
        <div className="weather-band-still min-w-0 flex-1 big-text:max-md:flex-none py-1">
          <p className="sr-only">{sentence}</p>
          <div aria-hidden>{now}</div>
        </div>
        {ready && (
          <Button
            variant="outline"
            size="sm"
            onClick={toggle}
            aria-expanded={paused}
            aria-controls={detailId}
            // after: で押せる範囲を帯の全体に広げる（流れている字を押しても効くように）
            className="shrink-0 big-text:h-auto big-text:shrink big-text:max-md:self-end big-text:whitespace-normal border-mirai-on-ticker after:absolute after:inset-0 after:content-['']"
          >
            {paused ? (
              <Play className="size-4 motion-reduce:hidden" aria-hidden />
            ) : (
              <Pause className="size-4 motion-reduce:hidden" aria-hidden />
            )}
            <ChevronDown
              className={`size-4 motion-safe:hidden ${paused ? "rotate-180" : ""}`}
              aria-hidden
            />
            {/* ボタンだけをたどる人に、何の「詳しく」かを伝える */}
            <span className="sr-only">天気を</span>
            <span className="motion-reduce:hidden">
              {paused ? "閉じて流す" : "止めて詳しく見る"}
            </span>
            <span className="motion-safe:hidden">
              {paused ? "閉じる" : "詳しく見る"}
            </span>
          </Button>
        )}
      </div>
      <div id={detailId} className="weather-band-detail pt-3">
        {detail}
      </div>
    </div>
  );
}
