import { NoticeActions } from "@/components/notice/notice-actions";
import { PageNotice } from "@/components/notice/page-notice";
import { BillSearchForm } from "@/features/bills/client/components/bill-search-form";

/**
 * 見つからないときも、黙ってトップへ飛ばさず、その場で伝える。
 * サイトの更新の直後などは一時的に開けないことがあるので、時間をおいて開き直す道も示す。
 */
export function NotFoundNotice() {
  return (
    <PageNotice
      title={["このページを", "開けませんでした"]}
      actions={
        <>
          {/* 古いリンクや住所の打ち間違いで来た人が、ここから見たい議案へ行けるように */}
          <div className="w-full max-w-sm pb-4 text-left">
            <h2 className="pb-2 text-center text-base font-bold">
              見たい議案を探す
            </h2>
            <BillSearchForm />
          </div>
          <NoticeActions />
        </>
      }
    >
      <p>ページが見つかりませんでした。</p>
      <p>
        <span className="inline-block">アドレスが</span>
        <span className="inline-block">違っているかもしれません。</span>
      </p>
      <p>
        <span className="inline-block">サイトを更新した直後などは、</span>
        <span className="inline-block">一時的に開けないことがあります。</span>
      </p>
    </PageNotice>
  );
}
