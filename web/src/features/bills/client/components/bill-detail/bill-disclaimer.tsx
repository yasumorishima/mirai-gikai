import { Info } from "lucide-react";
import { NoteCard, NoteLink } from "@/components/top/note-card";
import { siteConfig } from "@/config/site.config";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";

/** AI でまとめた説明についての注意（トップと、議案のページの終わり） */
export function BillDisclaimer() {
  return (
    <NoteCard
      icon={Info}
      heading="このサイトの説明について"
      links={<NoteLink href={routes.faq()}>よくある質問</NoteLink>}
    >
      <p>
        <Phrased
          text={`${siteConfig.councilName}に出された議案などの公開情報をもとに、AIを使ってまとめたものです。正しく新しい内容になるよう努めていますが、正確さや完全さ、すぐに反映されることは保証できません。${
            siteConfig.features.aiChat
              ? "AIチャットは、不正確な答えや誤解を招く答えを出すことがあります。"
              : ""
          }正確な情報は、市の公式の文書で確かめてください。`}
        />
      </p>
    </NoteCard>
  );
}
