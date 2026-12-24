import Image from "next/image";
import type { ReactNode } from "react";
import { Container } from "@/components/layouts/container";

interface PageNoticeProps {
  /** 句ごとに分けて渡す（句の切れ目でだけ折り返す） */
  title: string[];
  children: ReactNode;
  actions: ReactNode;
}

/**
 * ページを開けなかったときなどに、何が起きたかと次にできることをその場で伝える。
 * （別のページへ黙って飛ばさない）
 */
export function PageNotice({ title, children, actions }: PageNoticeProps) {
  return (
    <Container className="pt-40 pb-16 md:pt-12">
      <div className="mx-auto flex max-w-xl flex-col items-center gap-8 text-center">
        <Image
          src="/images/readingbook_woman_green.png"
          alt=""
          width={180}
          height={191}
          priority
        />
        <div className="flex flex-col gap-4">
          <h1 className="text-[1.375rem] font-bold leading-[1.48] text-black">
            {title.map((phrase) => (
              <span key={phrase} className="inline-block">
                {phrase}
              </span>
            ))}
          </h1>
          <div className="flex flex-col gap-2 text-sm leading-relaxed text-mirai-text">
            {children}
          </div>
        </div>
        <div className="flex w-full flex-col items-center gap-3">{actions}</div>
      </div>
    </Container>
  );
}
