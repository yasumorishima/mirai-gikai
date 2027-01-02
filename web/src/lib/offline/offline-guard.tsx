"use client";

import { useEffect, useRef, useState } from "react";
import { NOTICE_EVENT } from "@/features/bill-difficulty/shared/utils/difficulty-notice";
import { leavingUrl } from "./leaves-page";

const NOTICE_MS = 8000;
/** これより早い 2 回目は、押し直しではなく 2 度押しとみなす */
const DOUBLE_PRESS_MS = 1000;

/**
 * 電波が無いときにリンクや「探す」を押すと、ページがブラウザのエラーの画面に替わり、
 * 「戻る」でも戻れないことがある。移る前に止めて知らせ、読んでいたページを残す。
 * 電波が無いという判定は外れることもあるので、同じものをもう一度押したら止めない
 */
export function OfflineGuard() {
  const [shown, setShown] = useState(false);
  const stopped = useRef<{ key: string; at: number } | null>(null);

  useEffect(() => {
    let timer = 0;
    const hide = () => {
      window.clearTimeout(timer);
      setShown(false);
    };
    const reset = () => {
      stopped.current = null;
      hide();
    };
    const guard = (event: Event, key: string) => {
      if (navigator.onLine) return;
      const last = stopped.current;
      const again = last?.key === key;
      if (again && Date.now() - last.at > DOUBLE_PRESS_MS) {
        hide();
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      if (!again) stopped.current = { key, at: Date.now() };
      window.dispatchEvent(
        new CustomEvent(NOTICE_EVENT, { detail: "offline" })
      );
      setShown(true);
      window.clearTimeout(timer);
      timer = window.setTimeout(hide, NOTICE_MS);
    };
    const onClick = (event: MouseEvent) => {
      const url = leavingUrl(event);
      if (url) guard(event, url);
    };
    const onSubmit = (event: SubmitEvent) => {
      const form = event.target;
      // お問い合わせは、送れなかったことを自分で知らせる
      if (form instanceof HTMLFormElement && form.hasAttribute("action")) {
        const words = [...new FormData(form)].map(([name, v]) => [
          name,
          String(v),
        ]);
        guard(event, JSON.stringify([form.action, words]));
      }
    };
    window.addEventListener("click", onClick, true);
    window.addEventListener("submit", onSubmit, true);
    window.addEventListener("online", reset);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("submit", onSubmit, true);
      window.removeEventListener("online", reset);
    };
  }, []);

  return (
    <div
      role="status"
      className={
        shown
          ? "pointer-events-none fixed inset-x-4 bottom-6 z-[60] mx-auto w-fit rounded-2xl bg-black px-4 py-3 text-base leading-relaxed font-bold text-white shadow-lg [word-break:auto-phrase] print:hidden"
          : "sr-only"
      }
    >
      {shown && (
        <>
          <div>電波が無いようです。</div>
          <div>つながってから、もう一度押してください。</div>
        </>
      )}
    </div>
  );
}
