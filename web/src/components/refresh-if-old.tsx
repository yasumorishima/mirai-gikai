"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { todayInJapan } from "@/features/council-sessions/shared/utils/session-period";

const WAIT_MS = 1500;
const MAX_TRIES = 3;

/**
 * ためたページは、日が変わって最初に開いた人には前の日の分が出る（裏で作り直しが始まる）。
 * 作った日が今日でなければ、少し待って読み直す（題や文章は同じなので、日付の所だけ変わる）
 *
 * 読み直しは、失敗するとページごと開き直されて、読んでいたページがブラウザのエラーの画面に
 * 替わる。先に届くかを確かめ、電波が無いときやサーバーが止まっているときは何もしない
 */
export function RefreshIfOld({ madeOn }: { madeOn: string }) {
  const router = useRouter();
  useEffect(() => {
    if (madeOn === todayInJapan()) return;
    let tries = 0;
    let left = false;
    const timer = window.setInterval(() => {
      tries += 1;
      fetch(window.location.pathname, { method: "HEAD", cache: "no-store" })
        .then((response) => {
          if (response.ok && !left) router.refresh();
        })
        .catch(() => {});
      if (tries >= MAX_TRIES) window.clearInterval(timer);
    }, WAIT_MS);
    return () => {
      left = true;
      window.clearInterval(timer);
    };
  }, [madeOn, router]);
  return null;
}
