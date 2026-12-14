import Image from "next/image";
import { Container } from "@/components/layouts/container";
import { siteConfig } from "@/config/site.config";
import { SessionYearNav } from "@/features/council-sessions/client/components/session-year-nav";
import type { CouncilSession } from "@/features/council-sessions/shared/types";

interface HeroProps {
  sessions: CouncilSession[];
}

/**
 * トップの最初の画面。見出しの下に、年ごとの各回へのボタンを置く
 * （空いた場所と英語の「Scroll」の飾りの代わりに、すぐ押せるものを出す）
 */
export function Hero({ sessions }: HeroProps) {
  return (
    <div className="relative w-full">
      <Image
        src="/img/hero_background.png"
        alt=""
        fill
        priority
        className="object-cover"
        sizes="100vw"
        quality={85}
      />
      <div className="relative pt-40 pb-10 md:pt-32">
        <Container>
          <p className="font-bold text-xl md:text-2xl leading-relaxed">
            いま{siteConfig.councilName}で議論されていること <br />
            やさしい言葉で説明します
          </p>
          {siteConfig.features.showTeamMiraiSection && (
            <p className="mt-2 font-lexend text-xs">
              powered by Team Mirai &amp; AI
            </p>
          )}
          <div className="mt-6 rounded-2xl bg-white/90 p-4">
            <SessionYearNav sessions={sessions} />
          </div>
        </Container>
      </div>
    </div>
  );
}
