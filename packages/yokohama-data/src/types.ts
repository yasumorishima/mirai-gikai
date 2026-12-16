import type { SessionPeriod, UpcomingSession } from "./parse-schedule";
import type { VoteRow } from "./parse-votes";

/**
 * 横浜市会「議案及び審議結果」から取り込む事実のデータ。
 *
 * 市のサイトの文章は横浜市の著作物（サイトポリシー「３ 著作権について」）なので、
 * 公開リポジトリに入れるのは事実（議案名・番号・提出日・分類・結果・PDF のリンク）だけにする。
 * 「内容：」の文はここに含めず、手元のキャッシュにだけ書く（ContentCache）。
 */

export type BillKind = "bill" | "petition";

export type ScrapedBill = {
  /** 会期のスラッグと議案番号から作る、会期をまたいでも一意な鍵（例: r08-3:市報第7号） */
  key: string;
  /** 市のサイトの表記のままの議案番号（例: 市第46号議案・議第7号議案・請願第7号） */
  billNumber: string;
  /** 議案名（請願は件名） */
  name: string;
  kind: BillKind;
  /** 提出者の区分（例: 市長提出議案・議員提出議案・請願） */
  submitter: string;
  /** 提出日（YYYY-MM-DD）。読み取れなければ null */
  submittedOn: string | null;
  /** 一般議案・予算議案などの区分。書かれていなければ null */
  billType: string | null;
  /** 目次の分類（例: 条例の制定・補正予算・意見書の提出） */
  category: string;
  /** 議案の PDF（市のサイトの絶対 URL）。無ければ null */
  pdfUrl: string | null;
  /** 結果の表記のまま（例: 可決・不採択・附帯意見を付し可決）。会期中で未記入なら null */
  result: string | null;
  /** 結果に付いた資料（附帯意見の PDF など）。無ければ null */
  resultDocUrl: string | null;
  /** 議案に出された修正の動議（無ければ空） */
  amendments: Amendment[];
};

export type Amendment = {
  /** 動議の PDF */
  pdfUrl: string | null;
  /** 提出者の表記のまま（例: ○○君ほか７名） */
  proposers: string | null;
  /** 動議の結果（例: 否決） */
  result: string | null;
};

export type ScrapedSession = {
  /** 例: r08-3（臨時会は r05-r1 のように r を付ける） */
  slug: string;
  /** 例: 令和8年第3回定例会 */
  name: string;
  /** 西暦の年 */
  year: number;
  /** 取り込んだページの URL */
  sourceUrl: string;
  bills: ScrapedBill[];
};

/** data/yokohama/schedule.json（市会の日程のページから。事実だけ） */
export type ScheduleFile = {
  /** 会期のスラッグ → 初日・最終日 */
  periods: Record<string, SessionPeriod>;
  /** 今の回・次の回の本会議の予定 */
  upcoming: UpcomingSession[];
};

/** 手元だけに置く「内容：」の文（要約を書くときの参考。リポジトリには入れない） */
export type ContentCache = Record<string, string>;

export type ParsedSessionPage = {
  session: ScrapedSession;
  content: ContentCache;
};

/** data/yokohama/votes/<slug>.json（賛否一覧の PDF から。会派ごとの数だけ・事実だけ） */
export type VoteFile = {
  slug: string;
  /** 読んだ PDF（議決の日の順） */
  sources: { date: string; url: string }[];
  /** 議決の日の順・PDF の行の順 */
  votes: (VoteRow & { date: string; sourceUrl: string })[];
};
