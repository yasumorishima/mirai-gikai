/** 議案のもとの資料（どちらも市のサイト） */
export type BillSources = {
  /** 議案の本文（PDF）。市が載せていなければ null */
  pdfUrl: string | null;
  /** その定例会の議案の一覧 */
  listUrl: string;
};

type SessionSource = {
  sourceUrl: string;
  bills: readonly { billNumber: string; pdfUrl: string | null }[];
};

const CITY_SITE = "https://www.city.yokohama.lg.jp/";

/** 定例会のデータから、番号の合う議案の資料を取り出す。無ければ null */
export function findBillSources(
  session: SessionSource,
  billNumber: string | null | undefined
): BillSources | null {
  const bill = session.bills.find((b) => b.billNumber === billNumber);
  if (!bill || !session.sourceUrl.startsWith(CITY_SITE)) return null;
  return {
    pdfUrl: bill.pdfUrl?.startsWith(CITY_SITE) ? bill.pdfUrl : null,
    listUrl: session.sourceUrl,
  };
}
