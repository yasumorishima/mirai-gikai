import type { Metadata } from "next";
import { Container } from "@/components/layouts/container";
import { SavedBillList } from "@/features/saved-bills/client/components/saved-bill-list";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo/page-metadata";

export const metadata: Metadata = {
  ...pageMetadata({
    title: "しおりをはさんだ議案",
    description: "あとで読むために、しおりをはさんだ議案の一覧です。",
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
          <h1 className="text-2xl font-bold">しおりをはさんだ議案</h1>
          <p className="leading-relaxed">
            <Phrased text="しおりは、いまお使いのブラウザの中にだけ残ります。運営者には送りません。ほかの機器では見られません。" />
          </p>
        </div>
        <SavedBillList />
      </div>
    </Container>
  );
}
