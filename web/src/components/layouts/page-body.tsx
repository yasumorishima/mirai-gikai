import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Container } from "./container";

/** ページの中身。終わりに、このページのこと（人に教える・作り方）を色の違う帯で分けて出す */
export function PageBody({
  children,
  end,
  wide = false,
}: {
  children: ReactNode;
  end: ReactNode;
  /** 広い画面で、本文を横に広げる（main-layout.tsx の WIDE_PATHS にも足す） */
  wide?: boolean;
}) {
  return (
    <>
      {/* 上は固定ヘッダーの高さぶん空ける（スマホは 2 行） */}
      <Container
        className={cn(
          "pt-40 pb-10 md:pt-12",
          wide ? "wide:max-w-[71.5rem]" : "wide:max-w-[700px]"
        )}
      >
        {children}
      </Container>
      {end && <EndBand>{end}</EndBand>}
    </>
  );
}

/** 本文の下の、このページのことを書く帯 */
function EndBand({ children }: { children: ReactNode }) {
  return (
    <div className="about-band bg-mirai-about py-7 print:bg-transparent">
      <Container>
        <h2 className="sr-only">このページについて</h2>
        <div className="flex flex-col gap-3">{children}</div>
      </Container>
    </div>
  );
}
