"use client";

import { Square, Volume2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { splitForSpeech } from "../../../shared/utils/speech-chunks";
import {
  collectReadAloudText,
  READ_ALOUD_ATTR,
} from "../../utils/read-aloud-text";

/** 日本語の声があれば選ぶ（無ければ言語の指定だけでブラウザに任せる） */
function japaneseVoice(): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find((v) => v.lang === "ja-JP" && v.localService) ??
    voices.find((v) => v.lang.replace("_", "-").startsWith("ja"))
  );
}

/**
 * 題名・あらまし・本文を、ブラウザに入っている読み上げの機能で読む。
 * 文はサーバーにも外にも送らない。読み上げに対応していないブラウザではボタンを出さない。
 */
export function ReadAloudButton() {
  const [supported, setSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  // 止めたあとに前の読み上げの終わりの知らせで状態を戻さないための番号
  const runRef = useRef(0);

  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    setSupported(true);
    // ほかのページへ移ったら読むのをやめる
    const stop = () => {
      runRef.current += 1;
      window.speechSynthesis.cancel();
    };
    window.addEventListener("pagehide", stop);
    return () => {
      window.removeEventListener("pagehide", stop);
      stop();
    };
  }, []);

  if (!supported) return null;

  const stop = () => {
    runRef.current += 1;
    window.speechSynthesis.cancel();
    setSpeaking(false);
  };

  const start = () => {
    const chunks = splitForSpeech(
      collectReadAloudText(document.querySelectorAll(`[${READ_ALOUD_ATTR}]`))
    );
    if (chunks.length === 0) return;
    const synth = window.speechSynthesis;
    synth.cancel();
    const run = ++runRef.current;
    const voice = japaneseVoice();
    const finish = () => {
      if (runRef.current === run) setSpeaking(false);
    };
    chunks.forEach((chunk, i) => {
      const utterance = new SpeechSynthesisUtterance(chunk);
      utterance.lang = "ja-JP";
      if (voice) utterance.voice = voice;
      utterance.onerror = finish;
      if (i === chunks.length - 1) utterance.onend = finish;
      synth.speak(utterance);
    });
    setSpeaking(true);
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={speaking ? stop : start}
      className="text-xs gap-1"
    >
      {speaking ? (
        <Square className="size-4" aria-hidden="true" />
      ) : (
        <Volume2 className="size-5" aria-hidden="true" />
      )}
      {speaking ? "読み上げを止める" : "読み上げる"}
    </Button>
  );
}
