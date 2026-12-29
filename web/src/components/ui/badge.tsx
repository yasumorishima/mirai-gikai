import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { wrapTextRuns } from "@/lib/rubyful/wrap-text-runs";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center justify-center rounded-md border px-2 py-0.5 text-xs font-medium w-fit whitespace-nowrap shrink-0 [&>svg]:size-3 gap-1 [&>svg]:pointer-events-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive transition-[color,box-shadow] overflow-hidden",
  {
    variants: {
      variant: {
        default:
          "border-2 border-mirai-main bg-mirai-main font-bold text-mirai-on-main [print-color-adjust:exact] [a&]:hover:opacity-90",
        secondary:
          "border-transparent bg-secondary text-secondary-foreground [a&]:hover:bg-secondary/90",
        destructive:
          "border-transparent bg-destructive text-white [a&]:hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40 dark:bg-destructive/60",
        outline:
          "text-foreground [a&]:hover:bg-accent [a&]:hover:text-accent-foreground",
        muted:
          "border-muted-foreground/50 bg-white text-muted-foreground [a&]:hover:bg-gray-50",
        // 塗らずに枠だけ（否決・不採択など）
        frame:
          "border-2 border-mirai-main bg-transparent font-bold text-mirai-main [a&]:hover:opacity-90",
        // 黄（まだ決まっていない）
        key: "border-2 border-mirai-key bg-mirai-key font-bold text-mirai-on-key [print-color-adjust:exact] forced-colors:border-[CanvasText] [a&]:hover:opacity-90",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

function Badge({
  className,
  variant,
  asChild = false,
  children,
  ...props
}: ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "span";

  return (
    <Comp
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    >
      {/* 中に置いた文字は span にまとめる（ふりがなが付いても崩れない） */}
      {asChild ? children : wrapTextRuns(children)}
    </Comp>
  );
}

export { Badge, badgeVariants };
