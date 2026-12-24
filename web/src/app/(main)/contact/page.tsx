import { ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { Container } from "@/components/layouts/container";
import {
  LegalPageLayout,
  LegalParagraph,
} from "@/components/layouts/legal-page-layout";
import { NewTabNote } from "@/components/ui/new-tab-note";
import { siteConfig } from "@/config/site.config";
import { getBillByIdInPlainWords } from "@/features/bills/server/loaders/get-bill-by-id";
import { ContactForm } from "@/features/contact/client/components/contact-form";
import { contactInitialForBill } from "@/features/contact/shared/utils/bill-contact";
import { getAllCouncilSessions } from "@/features/council-sessions/server/loaders/get-all-council-sessions";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo/page-metadata";

export const metadata: Metadata = pageMetadata({
  title: "お問い合わせ",
  description: `${siteConfig.siteName}へのお問い合わせ`,
  path: routes.contact(),
});

type Props = {
  searchParams: Promise<{ bill?: string | string[] }>;
};

/** 議案ページの「誤りを知らせる」から来たときの議案（読めなくてもフォームは出す） */
async function findBillToReport(billId: string | undefined) {
  if (!billId) return null;
  try {
    const bill = await getBillByIdInPlainWords(billId);
    if (!bill) return null;
    const sessions = bill.council_session_id
      ? await getAllCouncilSessions()
      : [];
    const title = bill.bill_content?.title ?? bill.name;
    return {
      id: bill.id,
      title,
      initial: contactInitialForBill({
        title,
        billNumber: bill.bill_number,
        sessionName:
          sessions.find((s) => s.id === bill.council_session_id)?.name ?? null,
      }),
    };
  } catch (e) {
    unstable_rethrow(e);
    console.error("お問い合わせの議案を読めませんでした", e);
    return null;
  }
}

export default async function ContactPage({ searchParams }: Props) {
  const { bill: billParam } = await searchParams;
  const bill = await findBillToReport(
    Array.isArray(billParam) ? billParam[0] : billParam
  );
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
        <LegalParagraph>
          いただいた内容の扱いは、
          <Link
            href={routes.privacy()}
            className="underline underline-offset-2"
          >
            プライバシーポリシー
          </Link>
          に書いています。
        </LegalParagraph>
        {bill && (
          <div
            key={`bill-${bill.id}`}
            className="flex flex-col gap-2 rounded-2xl border border-mirai-panel bg-white p-4 text-sm text-mirai-text"
          >
            <p>下の件名に、この議案の名前を入れてあります</p>
            <p className="text-base font-bold">
              <Phrased text={bill.title} />
            </p>
            <Link
              href={routes.billDetail(bill.id)}
              // 書いている途中で見に行っても、入力した内容が消えないように別のタブで開く
              target="_blank"
              className="inline-flex min-h-11 items-center gap-1 self-start font-bold underline underline-offset-2"
            >
              <span>
                議案のページを見る
                <NewTabNote />
              </span>
              <ExternalLink className="size-4 shrink-0" aria-hidden />
            </Link>
          </div>
        )}
        <ContactForm
          // 別の議案から来たら、入れておく件名も作り直す
          key={bill?.id ?? "none"}
          initial={bill?.initial}
        />
      </Container>
    </LegalPageLayout>
  );
}
