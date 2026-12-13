/**
 * サイト設定ファイル（Admin）
 *
 * Fork して別の地方議会向けに使用する場合はこのファイルを変更してください。
 * web 側の `web/src/config/site.config.ts` と値を揃える必要があります。
 *
 * @see FORK_GUIDELINES.md
 * @see docs/20260304_1000_別地域向けfork手順.md
 */
export const siteConfig = {
  /** 「みらい議会」の名称を使う場合は「みらい議会＠地域名」形式にすること */
  siteName: "みらい議会＠横浜市",
  /** 自治体名（例: "サンプル市" / "サンプル県" / "サンプル町"） */
  cityName: "横浜市",
  /** 議会名（例: "サンプル市議会" / "サンプル県議会"） */
  councilName: "横浜市会",
  /** 住民の呼称（例: "市民" / "県民" / "区民" / "町民"）。AIプロンプトから参照する */
  residentTerm: "市民",
  councilBaseUrl: "https://www.city.yokohama.lg.jp/shikai/",
  councilBillsDetailUrl: "https://www.city.yokohama.lg.jp/shikai/kiroku/kekka/",
  /**
   * 会派名の例。AI情報収集のプロンプトで、会派名の表記ゆれを吸収するために使う。
   * fork 先の議会で実際に使われている会派名を列挙すること。
   */
  councilFactionExamples:
    "自由民主党、公明党、立憲民主党、日本維新の会、国民民主党、日本共産党、地域政党よこはま等",
} as const;
