import type { Metadata } from "next";
import { Container } from "@/components/layouts/container";
import {
  LegalList,
  LegalPageLayout,
  LegalParagraph,
  LegalSectionTitle,
} from "@/components/layouts/legal-page-layout";
import { siteConfig } from "@/config/site.config";
import { routes } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo/page-metadata";

export const metadata: Metadata = pageMetadata({
  title: "利用規約",
  description: `${siteConfig.siteName}の利用規約`,
  path: routes.terms(),
});

/**
 * このサイトにある機能（読む・探す・お問い合わせ）についてだけ書く。
 * AI チャット・AI インタビューを有効にするときは、入力の決まりと記録の扱いを先にここへ足す。
 */
export default function TermsPage() {
  return (
    <LegalPageLayout
      title="利用規約"
      description={`${siteConfig.siteName}を使うときの基本的な決まりです。`}
      className="pt-40 md:pt-12"
    >
      <Container className="space-y-10">
        <p className="text-sm text-mirai-text-muted">
          最終更新日：2026年12月24日
        </p>

        <LegalParagraph>
          {siteConfig.siteName}
          （以下「本サービス」といいます。）をご利用いただく場合、以下の規約に同意いただいたものとみなします。
        </LegalParagraph>

        <section className="space-y-4">
          <LegalSectionTitle>第1条（本サービスについて）</LegalSectionTitle>
          <LegalParagraph>
            {`本サービスは、${siteConfig.operator.name}（以下「運営者」といいます。）が個人で運営しています。${siteConfig.cityName}・${siteConfig.councilName}や、政党「チームみらい」の公式のサービスではありません。`}
          </LegalParagraph>
        </section>

        <section className="space-y-4">
          <LegalSectionTitle>第2条（禁止事項）</LegalSectionTitle>
          <LegalParagraph>
            本サービスの利用にあたり、次の行為をしてはなりません。
          </LegalParagraph>
          <LegalList
            items={[
              "法令に反する行為、またはそれを助ける行為",
              "ほかの人の著作権・肖像権・プライバシー・名誉などを侵す行為",
              "お問い合わせフォームから、脅迫、嫌がらせ、差別的な内容、宣伝、同じ内容の繰り返しなどを送る行為",
              "ほかの人や団体になりすます行為",
              "本サービスの情報を改ざんし、誤解を招く形で使う行為",
              "サーバーに過剰な負荷をかける、不正に侵入するなど、運営を妨げる行為",
            ]}
          />
        </section>

        <section className="space-y-4">
          <LegalSectionTitle>第3条（違反への対応）</LegalSectionTitle>
          <LegalParagraph>
            前条に当たる行為があったと運営者が判断した場合、事前に知らせることなく、送られた内容の削除、利用の制限など、必要な対応をとることがあります。
          </LegalParagraph>
        </section>

        <section className="space-y-4">
          <LegalSectionTitle>第4条（著作権など）</LegalSectionTitle>
          <LegalParagraph>
            本サービスの文章・画像などの権利は、運営者または正当な権利者にあります。私的な利用や引用など、法令で認められた範囲でお使いください。ページへのリンクは自由です。
          </LegalParagraph>
          <LegalParagraph>
            本サービスのプログラムは、AGPL-3.0というライセンス（追加の条件があります）で公開しています。プログラムの利用には、そのライセンスの条件が適用されます。
          </LegalParagraph>
        </section>

        <section className="space-y-4">
          <LegalSectionTitle>第5条（情報に係る不保証）</LegalSectionTitle>
          <LegalParagraph>
            議案の要約は、公開されている資料をもとにAIで作っており、誤りが含まれることがあります。運営者は、本サービスの情報の正確性、完全性、最新性、有用性等について、いかなる保証も行いません。重要な判断の際は、議案の原文などの公式情報をご確認ください。
          </LegalParagraph>
        </section>

        <section className="space-y-4">
          <LegalSectionTitle>第6条（サービスの変更・停止）</LegalSectionTitle>
          <LegalParagraph>
            運営者は、事前に知らせることなく本サービスの内容を変更・停止できるものとし、それにより生じた損害について、法令で認められる範囲で責任を負いません。
          </LegalParagraph>
        </section>

        <section className="space-y-4">
          <LegalSectionTitle>第7条（規約の変更）</LegalSectionTitle>
          <LegalParagraph>
            運営者は必要に応じて本規約を変更することができ、変更後に本サービスを利用した場合、その変更に同意いただいたものとみなします。
          </LegalParagraph>
        </section>

        <section className="space-y-4">
          <LegalSectionTitle>第8条（準拠法・管轄）</LegalSectionTitle>
          <LegalParagraph>
            {`本規約は日本法に準拠し、本サービスに関連して生じる一切の紛争については、${siteConfig.operator.jurisdiction}を第一審の専属的合意管轄裁判所とします。`}
          </LegalParagraph>
        </section>
      </Container>
    </LegalPageLayout>
  );
}
