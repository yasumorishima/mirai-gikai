import type { Metadata } from "next";
import {
  LegalList,
  LegalPageLayout,
  LegalParagraph,
  LegalSectionTitle,
} from "@/components/layouts/legal-page-layout";
import Link from "@/components/link";
import { siteConfig } from "@/config/site.config";
import { env } from "@/lib/env";
import { routes } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo/page-metadata";

export const metadata: Metadata = pageMetadata({
  title: "プライバシーポリシー",
  description: `${siteConfig.siteName}のプライバシーポリシー`,
  path: routes.privacy(),
});

/**
 * このサイトが実際に受け取る・送る情報だけを書く。
 * 情報の送り先や保存する物を足したとき（AI チャット・AI インタビューを有効にするときも）は、
 * 先にここを直す。
 */
export default function PrivacyPage() {
  return (
    <LegalPageLayout
      className="bg-transparent pt-40 md:pt-12"
      title="プライバシーポリシー"
      description={`${siteConfig.siteName}で、個人情報などをどう扱うかを説明します。`}
    >
      <div className="space-y-8">
        <p className="text-sm text-mirai-text-muted">
          最終更新日：2026年12月25日
        </p>

        <section className="space-y-4 rounded-2xl border border-mirai-panel bg-white p-5">
          <LegalSectionTitle>かんたんに言うと</LegalSectionTitle>
          <LegalList
            items={[
              "会員登録もログインもありません。広告も出していません。",
              "お名前や住所をうかがうことはありません。",
              "お問い合わせで送っていただいた内容は、運営者がお答えや修正のために使います。",
            ]}
          />
        </section>

        <section className="space-y-4">
          <LegalSectionTitle>1. お問い合わせで受け取る情報</LegalSectionTitle>
          <LegalParagraph>
            お問い合わせフォームでは、種類・件名・内容と、返信が必要な場合だけメールアドレスを受け取ります。
          </LegalParagraph>
          <LegalList
            items={[
              "使いみち：お問い合わせへの返信、議案の内容やサイトの修正。メールアドレスは返信だけに使います。",
              "保存する場所：GitHub（ギットハブ）社のサービスの、公開していない場所に保存します。届いたことは、運営者のメールにも通知されます。",
              "続けて何度も送られるのを防ぐため、送信元のIPアドレス（通信に使う番号）を一時的に使います。",
            ]}
          />
        </section>

        <section className="space-y-4">
          <LegalSectionTitle>
            2. サイトを見たときに記録される情報
          </LegalSectionTitle>
          <LegalParagraph>
            サイトの公開にはVercel（バーセル）社のサービスを使っています。安全に動かすため、次の情報がVercel社のサーバーに記録されることがあります。
          </LegalParagraph>
          <LegalList
            items={[
              "IPアドレス、ブラウザや機器の種類、見たページのアドレスと日時",
              "「言葉で探す」で入れた言葉（ページのアドレスに入るため）。議案を探すために、データベースを預けているNeon（ネオン）社のサービスにも送ります。",
              "ページが表示されるまでの速さ（サイトを速くするために測っています）",
            ]}
          />
          <LegalParagraph>
            {env.analytics.gaTrackingId
              ? "どのページがよく見られているかを知るため、Googleアナリティクスを使っています。Googleアナリティクスはクッキーを使います。"
              : "Googleアナリティクスなど、見た人の動きを追うための分析サービスは使っていません。"}
          </LegalParagraph>
        </section>

        <section className="space-y-4">
          <LegalSectionTitle>
            3. お使いの機器に保存する設定・しおり・見た議案・区
          </LegalSectionTitle>
          <LegalParagraph>
            次に見るときも同じ設定で表示したり、しおりや見た議案から開いたりできるように、お使いのブラウザに保存します。ブラウザの設定から消せます。
          </LegalParagraph>
          <LegalList
            items={[
              "「詳しく」の切り替え（クッキー・1年間）",
              "「ふりがな」「大きく」「暗く」の切り替え（ブラウザの保存領域）",
              "「しおり」をはさんだ議案の番号・題名・定例会の名前（ブラウザの保存領域）。運営者には送りません。しおりを外すと消えます。",
              "最近見た議案10件までの番号・題名・定例会の名前（ブラウザの保存領域）。運営者には送りません。「しおり」のページの「最近見た議案を消す」で消せます。",
              "お問い合わせを書いている途中で、ページの一部が届かず「読み直す」を押したときの、書いた文（ブラウザの保存領域）。運営者には送りません。開き直して欄に戻したら、すぐ消します。",
              "「区のまとめ」でトップページに入口を出した区の名前（ブラウザの保存領域）。運営者には送りません。「トップページに出すのをやめる」で消せます。",
            ]}
          />
        </section>

        <section className="space-y-4">
          <LegalSectionTitle>4. ふりがなと読み上げ</LegalSectionTitle>
          <LegalList
            items={[
              "「ふりがな」には、一般財団法人ルビ財団の「ルビフルボタン」というサービスを使っています。入れると、ページに書かれている文章（探した言葉が見出しに出るときは、それも）がそのサービスに送られ、読みが返ってきます。お問い合わせの欄に入力した内容は送りません。",
              "「ふりがな」を入れると、必要なプログラムをこのサービスの置き場所（Amazon社のサーバー）から読み込みます。そのとき、IPアドレスやブラウザの種類などが伝わります。使わないときは読み込みません。",
              "「読み上げる」には、お使いのブラウザや機器の読み上げ機能を使っています。ブラウザや機器によっては、読み上げる文章がその会社に送られることがあります。",
            ]}
          />
        </section>

        <section className="space-y-4">
          <LegalSectionTitle>5. ほかの人や会社に渡す場合</LegalSectionTitle>
          <LegalParagraph>
            上に書いたサービスの会社に保存や処理を任せるほかは、次の場合を除いて、個人情報をほかの人や会社に渡しません。
          </LegalParagraph>
          <LegalList
            items={[
              "ご本人の同意がある場合",
              "法令に基づいて求められた場合（裁判所・警察など）",
              "人の命・体・財産を守るために必要で、ご本人の同意を得ることが難しい場合",
            ]}
          />
          <LegalParagraph>
            上に書いたサービスの会社のサーバーは、日本の外にあることがあります。
          </LegalParagraph>
        </section>

        <section className="space-y-4">
          <LegalSectionTitle>6. 保管する期間</LegalSectionTitle>
          <LegalParagraph>
            お問い合わせの内容とメールアドレスは、対応に必要な間と、法令で決められた間だけ保管し、その後は消します。
          </LegalParagraph>
        </section>

        <section className="space-y-4">
          <LegalSectionTitle>7. このページの変更</LegalSectionTitle>
          <LegalParagraph>
            内容は、必要に応じて変えることがあります。変えたときは、このページに載せ、最終更新日を書き直します。
          </LegalParagraph>
        </section>

        <section className="space-y-4">
          <LegalSectionTitle>8. 確認・訂正・削除の窓口</LegalSectionTitle>
          <LegalParagraph>
            送っていただいた個人情報の確認・訂正・削除のご希望は、下のフォームから運営者（
            {siteConfig.operator.name}）へお知らせください。
          </LegalParagraph>
          <LegalParagraph>
            <Link
              href={routes.contact()}
              className="underline underline-offset-2"
            >
              お問い合わせフォーム
            </Link>
          </LegalParagraph>
        </section>
      </div>
    </LegalPageLayout>
  );
}
