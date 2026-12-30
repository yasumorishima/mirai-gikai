import { getBillShareData } from "@/features/bills/client/utils/share";
import type { BillWithContent } from "@/features/bills/shared/types";
import { PageShareButton } from "../../../client/components/share/page-share-button";

/** 議案のページの終わりの「人に教える」。しおりのボタンと 1 段に並べる */
export async function BillShareButtons({ bill }: { bill: BillWithContent }) {
  const { shareUrl, shareMessage, thumbnailUrl } = await getBillShareData(bill);

  return (
    <PageShareButton
      compact
      shareMessage={shareMessage}
      shareUrl={shareUrl}
      thumbnailUrl={thumbnailUrl}
    />
  );
}
