import type { Metadata } from "next";
import { NoticeActions } from "@/components/notice/notice-actions";
import { PageNotice } from "@/components/notice/page-notice";
import { siteConfig } from "@/config/site.config";

export const metadata: Metadata = {
  title: `ページを開けませんでした | ${siteConfig.siteName}`,
  robots: { index: false },
};

/**
 * 見つからないときも、黙ってトップへ飛ばさず、その場で伝える。
 * サイトの更新の直後などは一時的に開けないことがあるので、時間をおいて開き直す道も示す。
 */
export default function NotFound() {
  return (
    <PageNotice
      title={["このページを", "開けませんでした"]}
      actions={<NoticeActions />}
    >
      <p>ページが見つかりませんでした。</p>
      <p>
        <span className="inline-block">サイトを更新した直後などは、</span>
        <span className="inline-block">一時的に開けないことがあります。</span>
      </p>
      <p>
        <span className="inline-block">少し時間をおいてから、</span>
        <span className="inline-block">もう一度開いてください。</span>
      </p>
    </PageNotice>
  );
}
