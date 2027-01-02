"use client";

import * as SwitchPrimitive from "@radix-ui/react-switch";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

function Switch({
  className,
  ...props
}: ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "peer data-[state=checked]:bg-mirai-switch-on data-[state=unchecked]:bg-input focus-visible:border-mirai-focus focus-visible:ring-mirai-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background dark:data-[state=unchecked]:bg-input/80 inline-flex h-[1.5rem] w-10 shrink-0 items-center rounded-full border border-transparent shadow-xs transition-all outline-hidden focus-visible:ring-[3px] cursor-pointer disabled:cursor-not-allowed disabled:opacity-50",
        // 高さは字に合わせているので、幅とつまみも同じ刻みにする（globals.css の --spacing をここだけ戻す）
        "big-text:[--spacing:0.25rem]",
        // OS が色を決める表示（強制カラー）では塗りが消えるので、つまみと塗りをその色で出す
        "forced-colors:border-[ButtonText] forced-colors:data-[state=checked]:bg-[Highlight]",
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          "bg-white dark:data-[state=unchecked]:bg-foreground data-[state=checked]:bg-mirai-on-switch pointer-events-none block size-5 rounded-full ring-0 transition-transform data-[state=checked]:translate-x-[calc(100%-2px)] data-[state=unchecked]:translate-x-0 forced-colors:bg-[ButtonText] forced-colors:data-[state=checked]:bg-[HighlightText]"
        )}
      />
    </SwitchPrimitive.Root>
  );
}

export { Switch };
