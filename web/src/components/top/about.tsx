import { NewTabNote } from "@/components/ui/new-tab-note";
import { siteConfig } from "@/config/site.config";
import { Phrased } from "@/lib/phrase/phrased";
import { LinkButton } from "./link-button";

export function About() {
  return (
    <div className="py-10">
      <div className="flex flex-col gap-4">
        {/* ヘッダー */}
        <div className="flex flex-col gap-4">
          {/* 本家は英語の「About」の文字の絵。この版は英語の飾りを使わず、日本語を見出しにする */}
          <h2 className="text-[1.75rem] font-bold leading-tight">
            {siteConfig.siteName}とは
          </h2>
        </div>

        {/* コンテンツ */}
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <p className="text-[0.9375rem] leading-[1.75rem] text-black">
              <Phrased
                text={`${siteConfig.siteName}は、${siteConfig.siteDescription}。`}
              />
            </p>
          </div>

          {/* もっと詳しく知るボタン */}
          {siteConfig.externalLinks.aboutNote && (
            <LinkButton
              href={siteConfig.externalLinks.aboutNote}
              icon={{
                src: "/icons/note-icon.png",
                monochrome: true,
                width: 25,
                height: 25,
              }}
            >
              {siteConfig.siteName}とは
            </LinkButton>
          )}

          {/* 非公式運営時: 帰属・免責表記 */}
          {!siteConfig.features.showTeamMiraiSection && (
            <div className="flex flex-col gap-4 pt-2 border-t border-gray-200">
              <div className="flex flex-col gap-3 text-sm leading-relaxed text-mirai-text">
                <p>
                  <Phrased text="政党「チームみらい」が作った「みらい議会」をもとに、個人が作っています。チームみらいの公式サイトではありません。" />
                </p>
                {/* <p> だと、ふりがなが中身を書き換えてリンクが効かなくなる */}
                <div role="paragraph">
                  <Phrased text="意見や誤りの知らせは、党ではなく、" />
                  <a
                    href={siteConfig.operator.contactUrl}
                    {...(siteConfig.operator.contactUrl.startsWith("/")
                      ? {}
                      : { target: "_blank", rel: "noreferrer" })}
                    className="font-bold underline underline-offset-2"
                  >
                    <Phrased text="このサイトの運営者" />
                    {!siteConfig.operator.contactUrl.startsWith("/") && (
                      <NewTabNote />
                    )}
                  </a>
                  <Phrased text="に送ってください。" />
                </div>

                <div className="flex flex-col gap-4">
                  <LinkButton
                    href="https://team-mir.ai/"
                    icon={{
                      src: "/img/logo.svg",
                      width: 23,
                      height: 22,
                    }}
                  >
                    「チームみらい」について
                  </LinkButton>

                  <LinkButton
                    href="https://gikai.team-mir.ai/"
                    icon={{
                      src: "/icons/interview-icon-3.svg",
                      monochrome: true,
                      width: 18,
                      height: 17,
                    }}
                  >
                    <span className="inline-block">本家「みらい議会」</span>
                    <span className="inline-block">（国会版）を見に行く</span>
                  </LinkButton>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
