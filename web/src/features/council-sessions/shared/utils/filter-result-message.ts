/**
 * 絞り込んだあとの件数の文。画面に出し、変わったら画面読み上げでも伝える（role="status"）。
 * これから掲載される議案は、要約のある議案と分けて数える。
 */
export function filterResultMessage(
  billCount: number,
  comingSoonCount: number
): string {
  if (billCount === 0 && comingSoonCount === 0) {
    return "該当する議案がありません";
  }
  const comingSoon =
    comingSoonCount > 0
      ? `（ほかに、これから掲載される議案 ${comingSoonCount}件）`
      : "";
  if (billCount === 0) {
    return `これから掲載される議案が ${comingSoonCount}件あります`;
  }
  return `${billCount}件の議案${comingSoon}`;
}
