import { Bookmark } from "lucide-react";
import type { Metadata } from "next";
import { IconLabel } from "@/components/icon-label";
import { Container } from "@/components/layouts/container";
import { NoScriptNote } from "@/components/no-script-note";
import { RecentBillList } from "@/features/saved-bills/client/components/recent-bill-list";
import { SavedBillList } from "@/features/saved-bills/client/components/saved-bill-list";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo/page-metadata";

export const metadata: Metadata = {
  ...pageMetadata({
    title: "しおりと、最近見た議案",
    description:
      "あとで読むために、しおりをはさんだ議案と、最近見た議案の一覧です。",
    path: routes.savedBills(),
  }),
  // 見る人ごとに中身が違うので、検索エンジンに載せない
  robots: { index: false },
};

export default function Page() {
  return (
    // 上は固定ヘッダーの高さぶん空ける（スマホは 2 行）
    <Container className="pt-40 pb-8 md:pt-12">
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-3">
          <h1 className="text-2xl font-bold">しおりと、最近見た議案</h1>
          <p className="leading-relaxed">
            <Phrased text="しおりと、最近見た議案は、いまお使いのブラウザの中にだけ残ります。運営者には送りません。ほかの機器では見られません。" />
          </p>
        </div>
        <NoScriptNote>
          このブラウザでは JavaScript
          が止まっているため、しおりと、最近見た議案は出せません。
        </NoScriptNote>
        <section
          aria-labelledby="saved-bills"
          className="noscript:hidden flex flex-col gap-3"
        >
          <h2 id="saved-bills" className="text-lg font-bold">
            <IconLabel icon={Bookmark}>しおりをはさんだ議案</IconLabel>
          </h2>
          <SavedBillList />
        </section>
        <RecentBillList />
      </div>
    </Container>
  );
}
