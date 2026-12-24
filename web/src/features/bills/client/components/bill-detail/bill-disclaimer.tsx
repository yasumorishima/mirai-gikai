import { LinkButton } from "@/components/top/link-button";
import { siteConfig } from "@/config/site.config";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";

export function BillDisclaimer() {
  return (
    <div className="space-y-4 pb-6">
      <div className="space-y-2">
        <h3 className="text-sm font-bold text-black">
          このサイトの説明について
        </h3>
        <p className="text-xs leading-relaxed text-mirai-text-note">
          <Phrased
            text={`${siteConfig.councilName}に出された議案などの公開情報をもとに、AIを使ってまとめたものです。正しく新しい内容になるよう努めていますが、正確さや完全さ、すぐに反映されることは保証できません。${
              siteConfig.features.aiChat
                ? "AIチャットは、不正確な答えや誤解を招く答えを出すことがあります。"
                : ""
            }正確な情報は、市の公式の文書で確かめてください。`}
          />
        </p>
      </div>

      <LinkButton
        href={routes.faq()}
        icon={{
          src: "/icons/question-bubble.svg",
          monochrome: true,
          width: 22,
          height: 22,
        }}
      >
        よくある質問
      </LinkButton>
    </div>
  );
}
