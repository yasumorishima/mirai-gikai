import type { Metadata } from "next";
import { Container } from "@/components/layouts/container";
import {
  LegalPageLayout,
  LegalParagraph,
} from "@/components/layouts/legal-page-layout";
import { siteConfig } from "@/config/site.config";
import { ContactForm } from "@/features/contact/client/components/contact-form";
import { routes } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo/page-metadata";

export const metadata: Metadata = pageMetadata({
  title: "お問い合わせ",
  description: `${siteConfig.siteName}へのお問い合わせ`,
  path: routes.contact(),
});

export default function ContactPage() {
  return (
    <LegalPageLayout
      title="お問い合わせ"
      description={`${siteConfig.siteName}の運営者（${siteConfig.operator.name}）へのお問い合わせフォームです。`}
      className="pt-40 md:pt-12"
    >
      <Container className="space-y-8">
        <LegalParagraph>
          {/* 1 つの文字列にする（JSX で行を分けると「。」のあとに空白が入る） */}
          {
            "個人情報の確認・訂正・削除のご依頼、議案の内容の誤り、サイトの不具合などはこちらからお送りください。送信いただいた内容は運営者だけが読み、公開されることはありません。"
          }
        </LegalParagraph>
        <LegalParagraph>
          {siteConfig.siteName}
          はチームみらいの公式サービスではありません。党へのご意見は党の窓口へお寄せください。
        </LegalParagraph>
        <ContactForm />
      </Container>
    </LegalPageLayout>
  );
}
