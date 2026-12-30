import type { Metadata } from "next";
import { FoldGroup } from "@/components/fold-group";
import { FOLD_SUMMARY_CLASS, FoldMark } from "@/components/fold-mark";
import {
  LegalPageLayout,
  LegalParagraph,
} from "@/components/layouts/legal-page-layout";
import Link from "@/components/link";
import { NewTabNote } from "@/components/ui/new-tab-note";
import { siteConfig } from "@/config/site.config";
import { env } from "@/lib/env";
import { Phrased } from "@/lib/phrase/phrased";
import { feedPath, routes } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo/page-metadata";

export const metadata: Metadata = pageMetadata({
  title: "よくあるご質問",
  description: `${siteConfig.siteName}に関するよくあるご質問`,
  path: routes.faq(),
});

type FaqItem = {
  question: string;
  answer: React.ReactNode;
  /** false なら出さない（AI 機能を切っている版で、その機能の説明を出さないため） */
  show?: boolean;
};

const usesAiInput =
  siteConfig.features.aiChat || siteConfig.features.aiInterview;

/**
 * 連絡先のリンク。サイトの中のフォームなら「お問い合わせフォーム」、
 * 外のページ（SNS など）なら「連絡先」と書く（前に運営者の名前を書くので重ねない）
 */
const isContactForm = siteConfig.operator.contactUrl.startsWith("/");

function ContactLink() {
  const className = "underline underline-offset-2";
  if (isContactForm) {
    return (
      <Link href={routes.contact()} className={className}>
        お問い合わせフォーム
      </Link>
    );
  }
  return (
    <a
      href={siteConfig.operator.contactUrl}
      target="_blank"
      rel="noreferrer"
      className={className}
    >
      連絡先
      <NewTabNote />
    </a>
  );
}

const faqs: FaqItem[] = [
  {
    question: `${siteConfig.siteName}とは何ですか？`,
    answer: (
      <Phrased
        text={`${siteConfig.siteDescription}。議案の要約づくりにAIを活用し、${siteConfig.residentTerm}の皆さまが議会の動向を把握しやすくすることを目的としています。`}
      />
    ),
  },
  {
    question: "チームみらいの公式サービスですか？",
    answer: (
      <>
        <Phrased
          text={`いいえ、${siteConfig.siteName}はチームみらいの公式サービスではありません。「チームみらい」が開発・公開した「みらい議会」をベースに、有志が独自に運営している非公式サービスです。`}
        />
        <br />
        <Phrased
          text={`ご意見・不具合等は、チームみらい公式ではなく、運営者（${siteConfig.operator.name}）へ、`}
        />
        <ContactLink />
        <Phrased text="からご連絡ください。" />
      </>
    ),
  },
  {
    question: "議案の情報はどこから取得していますか？",
    answer: (
      <>
        <a
          href={siteConfig.councilBillsDetailUrl}
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-2"
        >
          {siteConfig.councilName}公式サイト
          <NewTabNote />
        </a>
        <Phrased text="に公開されている情報をもとに掲載しています。最新情報や正確な内容については公式サイトをご確認ください。" />
      </>
    ),
  },
  usesAiInput
    ? {
        question: "AIによる解説・回答は正確ですか？",
        answer: (
          <Phrased text="AIが生成する解説・回答は参考情報であり、正確性・完全性・最新性を保証するものではありません。重要な判断の際は必ず公式情報をご確認ください。" />
        ),
      }
    : {
        question: "AIで作った要約は正確ですか？",
        answer: (
          <>
            <Phrased text="議案の要約は、議会が公開している議案の資料をもとにAIで作っています。参考情報であり、正確性・完全性・最新性を保証するものではありません。大事なことを決めるときは、議案のページの「もとの資料」から、市のサイトの議案の本文や一覧を確かめてください。誤りに気づいたときは、" />
            <ContactLink />
            <Phrased text="からお知らせください。" />
          </>
        ),
      },
  {
    question: "個人情報はどのように扱われますか？",
    answer: (
      <>
        <Phrased text="詳細は" />
        <Link href={routes.privacy()} className="underline underline-offset-2">
          プライバシーポリシー
        </Link>
        <Phrased text="をご確認ください。" />
        {usesAiInput &&
          "AIチャット・インタビュー機能への入力内容には個人情報を含めないようお願いします。"}
      </>
    ),
  },
  {
    question: "不具合や意見はどこに連絡すればいいですか？",
    answer: (
      <>
        <Phrased text={`運営者（${siteConfig.operator.name}）へ、`} />
        <ContactLink />
        <Phrased text="からご連絡ください。なお、チームみらいの公式窓口への連絡はご遠慮ください。" />
      </>
    ),
  },
  {
    question: "AIアシスタントとの対話履歴はサーバー上に残りますか？",
    show: siteConfig.features.aiChat,
    answer: (
      <>
        AIアシスタントとの対話内容（質問や回答など）をサーバー上に保管しています。これは、以下の目的のために行っています。
        <ul>
          <li>・サービス品質の向上（回答内容の改善・バグ修正など）</li>
          <li>・不正利用やシステム障害の検知・防止</li>
        </ul>
        また、将来的には、対話履歴をもとに以下のような機能を提供する可能性があります。
        <ul>
          <li>
            ・利用者ごとの対話継続性の確保（過去の質問内容を踏まえた応答）
          </li>
          <li>・パーソナライズされた体験（おすすめ議案の提示など）</li>
        </ul>
        保存されたデータは、厳重なセキュリティのもと管理され、第三者に提供されることはありません。
      </>
    ),
  },
  {
    question: "新しく載せた議案を知らせてもらえますか？",
    answer: (
      <>
        <Phrased text="RSSリーダー（新しい記事を集めて知らせるアプリ）に、次のアドレスを登録すると、新しく要約を載せた議案が届きます。議案が出された日の新しいものから50件を載せています。" />
        <br />
        <span className="break-all font-mono select-all">
          {`${env.webUrl.replace(/\/+$/, "")}${feedPath()}`}
        </span>
      </>
    ),
  },
  {
    question: "市会の会議は、だれでも見られますか？",
    answer: (
      <>
        <Phrased text="はい。本会議も委員会も、インターネットの中継で見たり、会場で聞いたり（傍聴）できます。本会議の見かたは、" />
        <Link
          href={routes.watchCouncil()}
          className="underline underline-offset-2"
        >
          本会議を見るには
        </Link>
        <Phrased text="をご覧ください。" />
      </>
    ),
  },
  {
    question: "ふりがな（ルビ）はどのようにふっているのですか？",
    answer: (
      <>
        <Phrased text="ふりがな（ルビ）は、一般財団法人ルビ財団の「ルビフルボタン」というサービスを使用して、自動で表示しています。固有名詞などふりがなが不正確な箇所については、今後手動で正しいふりがなに変更していく予定です。" />
      </>
    ),
  },
];

export default function FaqPage() {
  return (
    <LegalPageLayout
      title="よくあるご質問"
      description={`${siteConfig.siteName}に関するよくあるご質問をまとめています。`}
      className="pt-40 md:pt-12"
    >
      <FoldGroup>
        {faqs
          .filter((faq) => faq.show !== false)
          .map((faq) => (
            // 質問だけを並べ、知りたいものを開く
            <details
              key={faq.question}
              className="rounded-2xl border border-mirai-panel bg-white px-4 py-2"
            >
              <summary className={FOLD_SUMMARY_CLASS}>
                <h2 className="min-w-0 text-base font-bold">
                  <Phrased text={faq.question} />
                </h2>
                <FoldMark />
              </summary>
              <LegalParagraph className="pt-1 pb-3 text-base text-mirai-text">
                {faq.answer}
              </LegalParagraph>
            </details>
          ))}
      </FoldGroup>
    </LegalPageLayout>
  );
}
