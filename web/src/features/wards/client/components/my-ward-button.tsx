"use client";

import { House, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { saveMyWard, useMyWard } from "../hooks/use-my-ward";

/** 見ている区を「自分の区」にして、トップからすぐ開けるようにするボタン */
export function MyWardButton({ ward }: { ward: string }) {
  const mine = useMyWard() === ward;
  const [message, setMessage] = useState("");
  const Icon = mine ? X : House;
  // 文節ごとに折り返す（ふりがなが付くと長くなり、狭い画面ではみ出すため）
  const label = mine
    ? ["トップページに", "出すのを", "やめる"]
    : ["トップページに", `${ward}への`, "入口を出す"];
  const press = () => {
    const saved = saveMyWard(mine ? null : ward);
    setMessage(
      !saved
        ? "このブラウザでは、残せませんでした。"
        : mine
          ? "トップページに出すのをやめました。"
          : `トップページから、${ward}のまとめをすぐ開けます。`
    );
  };
  return (
    <div className="flex flex-col gap-1 print:hidden">
      <Button
        variant="outline"
        onClick={press}
        className="h-auto min-h-12 w-full whitespace-normal rounded-2xl px-4 py-2 text-base font-bold"
      >
        <Icon className="size-5" aria-hidden="true" />
        {/* ふりがなが付いた文字は React が書き換えられないので、変わったら作り直す */}
        <span key={label.join("")} className="min-w-0">
          {label.map((phrase) => (
            <span key={phrase} className="inline-block">
              {phrase}
            </span>
          ))}
        </span>
      </Button>
      <div role="status" className="text-sm">
        {message && <p key={message}>{message}</p>}
      </div>
    </div>
  );
}
