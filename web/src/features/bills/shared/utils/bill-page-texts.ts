type BillForTexts = {
  name: string;
  bill_number: string | null;
  bill_content?: { title: string; summary: string } | null;
};

/**
 * 検索の結果・ブラウザのタブ・共有の札に出す、議案ページの題と説明。
 * 正式名（例「…歳入歳出決算」）だけでは中身が分からないので、やさしい題を使う。
 * 同じ題の議案があるので、ページの題には番号を付け、説明には定例会の名前も入れる
 * （番号は年ごとに振り直されるので、番号だけでは同じになるものがある）。
 */
export function billPageTexts(
  bill: BillForTexts,
  /** 定例会の名前（分からなければ渡さない） */
  sessionName?: string
): {
  /** 共有の札の題 */
  shareTitle: string;
  /** ページの題（サイト名は付けない） */
  pageTitle: string;
  /** 共有の札の説明 */
  shareDescription: string;
  /** 検索の結果に出す説明（正式名でも見つかるように、後ろに足す） */
  pageDescription: string;
} {
  const shareTitle = bill.bill_content?.title || bill.name;
  const summary = bill.bill_content?.summary ?? "";
  const source = [sessionName, bill.bill_number].filter(Boolean).join("・");
  const officialName = `正式な名前は「${bill.name}」${
    source ? `（${source}）` : ""
  }です。`;
  return {
    shareTitle,
    pageTitle: bill.bill_number
      ? `${shareTitle}（${bill.bill_number}）`
      : shareTitle,
    shareDescription: summary || officialName,
    pageDescription: `${summary}${officialName}`,
  };
}
