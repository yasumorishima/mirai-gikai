"use client";

import { Square, Volume2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { splitForSpeech } from "../../../shared/utils/speech-chunks";
import {
  collectReadAloudText,
  READ_ALOUD_ATTR,
} from "../../utils/read-aloud-text";

/** 日本語の声があれば選ぶ（端末の中の声を先に。無ければ言語の指定だけでブラウザに任せる） */
function japaneseVoice(): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  const ja = voices.filter((v) => v.lang.replace("_", "-").startsWith("ja"));
  return ja.find((v) => v.localService) ?? ja[0];
}

/** 止めたときに出る失敗の知らせ（ほんとうの失敗ではない） */
const CANCEL_ERRORS = new Set(["interrupted", "canceled"]);

/**
 * 題名・あらまし・本文を、ブラウザに入っている読み上げの機能で読む。
 * 文はサーバーにも外にも送らない。読み上げに対応していないブラウザではボタンを出さない。
 */
export function ReadAloudButton() {
  const [supported, setSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [failed, setFailed] = useState(false);
  // 止めたあとに前の読み上げの終わりの知らせで状態を戻さないための番号
  const runRef = useRef(0);
  // 読み終わるまで発話を持っておく（持たないと Chrome が途中で捨て、終わりの知らせが来ない）
  const utterancesRef = useRef<SpeechSynthesisUtterance[]>([]);

  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    setSupported(true);
    const synth = window.speechSynthesis;
    // 声の一覧は後から届くブラウザがあるので、先に頼んでおく
    synth.getVoices();
    const loadVoices = () => synth.getVoices();
    synth.addEventListener?.("voiceschanged", loadVoices);
    // ほかのページへ移ったら読むのをやめる（戻るで戻ったときに「止める」のまま残さない）
    const stop = () => {
      runRef.current += 1;
      utterancesRef.current = [];
      synth.cancel();
      setSpeaking(false);
    };
    window.addEventListener("pagehide", stop);
    return () => {
      synth.removeEventListener?.("voiceschanged", loadVoices);
      window.removeEventListener("pagehide", stop);
      runRef.current += 1;
      utterancesRef.current = [];
      synth.cancel();
    };
  }, []);

  if (!supported) return null;

  const stop = () => {
    runRef.current += 1;
    utterancesRef.current = [];
    window.speechSynthesis.cancel();
    setSpeaking(false);
  };

  const start = () => {
    const chunks = splitForSpeech(
      collectReadAloudText(document.querySelectorAll(`[${READ_ALOUD_ATTR}]`))
    );
    if (chunks.length === 0) return;
    setFailed(false);
    const synth = window.speechSynthesis;
    synth.cancel();
    // iPhone で画面を消した後などに一時停止のまま残っていると、新しく読ませても音が出ない
    synth.resume();
    const run = ++runRef.current;
    const voice = japaneseVoice();
    const finish = () => {
      if (runRef.current !== run) return;
      utterancesRef.current = [];
      setSpeaking(false);
    };
    const utterances = chunks.map((chunk, i) => {
      const utterance = new SpeechSynthesisUtterance(chunk);
      utterance.lang = "ja-JP";
      if (voice) utterance.voice = voice;
      utterance.onerror = (event) => {
        if (CANCEL_ERRORS.has(event.error)) return;
        // 途中の一文で失敗したら残りも止める（表示だけ戻って声が続かないように）
        if (runRef.current === run) {
          synth.cancel();
          setFailed(true);
        }
        finish();
      };
      if (i === chunks.length - 1) utterance.onend = finish;
      return utterance;
    });
    utterancesRef.current = utterances;
    for (const utterance of utterances) synth.speak(utterance);
    setSpeaking(true);
  };

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={speaking ? stop : start}
        className="min-h-12 w-full gap-1 px-1 has-[>svg]:px-1 text-sm"
      >
        {speaking ? (
          <Square className="size-4" aria-hidden="true" />
        ) : (
          <Volume2 className="size-4" aria-hidden="true" />
        )}
        {/* ふりがなが付いた文字は React が書き換えられないので、変わったら作り直す */}
        <span key={speaking ? "stop" : "start"}>
          {speaking ? (
            <>
              <span className="sr-only">読み上げを</span>止める
            </>
          ) : (
            "読み上げる"
          )}
        </span>
      </Button>
      <div role="status" className="contents">
        {failed && (
          <span className="col-span-full text-sm">
            この端末では、読み上げられませんでした。日本語の声が入っていないことがあります。
          </span>
        )}
      </div>
    </>
  );
}
