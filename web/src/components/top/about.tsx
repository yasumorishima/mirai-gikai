import { Users } from "lucide-react";
import { Container } from "@/components/layouts/container";
import { siteConfig } from "@/config/site.config";
import { BillDisclaimer } from "@/features/bills/client/components/bill-detail/bill-disclaimer";
import { Phrased } from "@/lib/phrase/phrased";
import { NoteCard, NoteLink } from "./note-card";

/**
 * トップの終わりの「このサイトのこと」。
 * 上の議案の部分と続いて見えないよう、背景の色を変えた帯にし、中をまとまりごとのカードに分ける。
 */
export function About({
  summaryLine,
}: {
  /** 要約がある議案の数の一文（summaryProgressLine） */
  summaryLine: string;
}) {
  return (
    <div className="about-band bg-mirai-about py-7 md:py-10 print:bg-transparent">
      <Container className="wide:max-w-[71.5rem]">
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            {/* 本家は英語の「About」の文字の絵。この版は英語の飾りを使わず、日本語を見出しにする */}
            <h2 className="text-[1.375rem] font-bold leading-snug text-black">
              {siteConfig.siteName}とは
            </h2>
            <p className="text-[0.9375rem] leading-relaxed text-mirai-text">
              <Phrased
                text={`${siteConfig.siteName}は、${siteConfig.siteDescription}。`}
              />
            </p>
            {siteConfig.externalLinks.aboutNote && (
              <NoteLink href={siteConfig.externalLinks.aboutNote}>
                もっとくわしく
              </NoteLink>
            )}
          </div>

          {/* 2 つの説明は、1 つの箱の中に線で区切って並べる（広い画面では横に 2 つの箱） */}
          <div className="flex flex-col divide-y divide-mirai-border rounded-xl border border-mirai-panel bg-white wide:grid wide:grid-cols-2 wide:gap-4 wide:divide-y-0 wide:border-0 wide:bg-transparent">
            {/* 非公式運営時: 帰属・免責表記 */}
            {!siteConfig.features.showTeamMiraiSection && (
              <NoteCard
                icon={Users}
                heading="チームみらいの公式サイトではありません"
                joined
                links={
                  <>
                    <NoteLink href="https://team-mir.ai/">
                      チームみらいについて
                    </NoteLink>
                    <NoteLink href="https://gikai.team-mir.ai/">
                      本家「みらい議会」
                    </NoteLink>
                    <NoteLink href={siteConfig.operator.contactUrl}>
                      意見や誤りを知らせる
                    </NoteLink>
                  </>
                }
              >
                <p>
                  <Phrased text="政党「チームみらい」が作った「みらい議会」（国会版）をもとに、個人が作っています。意見や誤りの知らせは、党ではなく、このサイトの運営者に送ってください。" />
                </p>
              </NoteCard>
            )}

            {/* AI でまとめたことの注意 */}
            <BillDisclaimer lead={summaryLine} joined />
          </div>
        </div>
      </Container>
    </div>
  );
}
