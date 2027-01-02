/**
 * web アプリの内部ルート定義
 *
 * app/ ディレクトリの page.tsx と 1:1 対応する。
 * Link href や router.push には必ずこのファイルの関数を使うこと。
 * 新しいページを追加したらここにもルートを追加し、テストを通すこと。
 */

/** 日程のページで、定例会ごとの欄に付ける id（例：session-r08-4） */
export function scheduleSessionAnchor(slug: string) {
  return `session-${slug}`;
}

/** 日程のページの「本会議を見るには」の見出しの id */
export const WATCH_COUNCIL_ANCHOR = "watch-council-heading";

/** 探すページの、題と件数の行の id（すぐ下に「しぼる」の欄がある） */
export const BILL_FILTERS_ANCHOR = "bill-filters";

/** 「市の工事」の一覧の、その契約の行の id */
export const workAnchor = (billId: string) => `work-${billId}` as const;

/** 請願の一覧・条例の一覧の見出しの id */
export const PETITIONS_LIST_ANCHOR = "petitions-list";
export const ORDINANCES_LIST_ANCHOR = "ordinances-list";
export const FACILITIES_LIST_ANCHOR = "facilities-list";
/** 議案のページの「まわりを、立体で見る」の id */
export const PLACE_ANCHOR = "place-around";
/** 「立体で見る市の建物と工事」の、市全体の地図 */
export const CITY_MAP_ANCHOR = "city-map";
/** 「区のまとめ」の、区ごとの議案の数の立体地図 */
export const WARD_MAP_ANCHOR = "ward-map";
export const PLACE_PARAM = "place";
export const WARD_PARAM = "ward";
export const WORKS_LIST_ANCHOR = "works-list";

/** 新しく要約を載せた議案の RSS（ページではないので routes には入れない） */
export const feedPath = () => "/feed.xml" as const;

/** 本会議の日を入れたカレンダーのファイル（ページではないので routes には入れない） */
export function plenaryCalendarPath(slug: string) {
  return `/schedule/calendar.ics?session=${encodeURIComponent(slug)}`;
}

/** 探すページの条件（住所の ? の名前。この順に並べる） */
type SearchConditions = {
  q?: string;
  tag?: string;
  ward?: string;
  kind?: string;
  result?: string;
  /** 西暦 */
  year?: number;
};

/** 条件を ? のあとの文字にする。条件が無ければ空 */
function searchQuery(
  { q, tag, ward, kind, result, year }: SearchConditions,
  more: { page?: number; all?: number } = {}
): string {
  const query = Object.entries({ q, tag, ward, kind, result, year, ...more })
    .filter(([, value]) => value)
    .map(([key, value]) => `${key}=${encodeURIComponent(String(value))}`)
    .join("&");
  return query && `?${query}`;
}

/** いちばん下の、行き先の一覧（スクリプトが動かないときのメニュー） */
export const SITE_LINKS_ANCHOR = "site-links";

export const routes = {
  // ── 静的ルート ──────────────────────────────────────
  home: () => "/" as const,
  terms: () => "/terms" as const,
  privacy: () => "/privacy" as const,
  contact: () => "/contact" as const,
  /** 議案の誤りを知らせる（種類と件名を、その議案のものにしておく） */
  contactAboutBill: (billId: string) => `/contact?bill=${billId}` as const,
  featureUnavailable: () => "/unavailable" as const,

  // ── 議案 ──────────────────────────────────────────
  billDetail: (billId: string) => `/bills/${billId}` as const,
  /** 「詳しく」の議案ページの置き場所。リンクには使わない（proxy.ts が /bills/[id] から振り分ける） */
  billDetailInDepth: (billId: string) => `/bills/${billId}/detail` as const,
  billOpinions: (billId: string) => `/bills/${billId}/opinions` as const,

  // ── インタビュー ──────────────────────────────────
  interviewLP: (billId: string) => `/bills/${billId}/interview` as const,
  interviewDisclosure: (billId: string) =>
    `/bills/${billId}/interview/disclosure` as const,
  interviewChat: (billId: string) => `/bills/${billId}/interview/chat` as const,

  // ── プレビュー（token 付き） ──────────────────────
  previewBillDetail: (billId: string, token: string) =>
    `/preview/bills/${billId}?token=${encodeURIComponent(token)}` as const,
  previewInterviewLP: (billId: string, token: string) =>
    `/preview/bills/${billId}/interview?token=${encodeURIComponent(token)}` as const,
  previewInterviewDisclosure: (billId: string, token: string) =>
    `/preview/bills/${billId}/interview/disclosure?token=${encodeURIComponent(token)}` as const,
  previewInterviewChat: (billId: string, token: string) =>
    `/preview/bills/${billId}/interview/chat?token=${encodeURIComponent(token)}` as const,

  // ── レポート ──────────────────────────────────────
  publicReport: (reportId: string) => `/report/${reportId}` as const,
  reportComplete: (reportId: string) => `/report/${reportId}/complete` as const,
  reportChatLog: (reportId: string) => `/report/${reportId}/chat-log` as const,

  // ── 定例会セッション ────────────────────────────────
  /** これまでの定例会（回ごとの議案の数） */
  sessions: () => "/sessions" as const,
  /** 1年の市会（その年に出された議案のまとめ）。year は西暦。無しはいちばん新しい年 */
  years: (year?: number) =>
    (year ? `/years?year=${year}` : "/years") as "/years" | `/years?${string}`,
  /** テーマの移り変わり（年ごとの議案の数） */
  themes: () => "/themes" as const,
  /** 議案が決まるまで（市会のしくみ） */
  guide: () => "/guide" as const,
  sessionBills: (slug: string) => `/sessions/${slug}/bills` as const,
  /** その回の議案のうち、結果の言葉（可決・不採択など）が同じものだけ（一覧の先頭へ飛ぶ） */
  sessionBillsByResult: (slug: string, result: string) =>
    `/sessions/${slug}/bills?result=${encodeURIComponent(result)}#session-bills` as const,
  /** その回の議案のうち、その会派が決まった結果と違う側だったものだけ */
  sessionBillsByFaction: (slug: string, faction: string) =>
    `/sessions/${slug}/bills?faction=${encodeURIComponent(faction)}#session-bills` as const,
  schedule: () => "/schedule" as const,
  /** 日程のページの「本会議を見るには」 */
  watchCouncil: () => `/schedule#${WATCH_COUNCIL_ANCHOR}` as const,
  /** 日程のページの、その定例会の欄（終わった回は畳んでいるので、session で開いて出す） */
  scheduleOfSession: (slug: string) =>
    `/schedule?session=${encodeURIComponent(slug)}#${scheduleSessionAnchor(slug)}` as const,

  // ── 言葉・テーマ・区で探す ────────────────────────────────
  search: () => "/search" as const,
  /** 言葉で探した結果 */
  searchByWord: (word: string) =>
    `/search?q=${encodeURIComponent(word)}` as const,
  /** テーマの議案。year（西暦）を付けると、その年の分だけ */
  searchByTag: (tagId: string, year?: number) =>
    `/search?tag=${encodeURIComponent(tagId)}${
      year ? `&year=${year}` : ""
    }` as const,
  /** 区の議案。year（西暦）を付けると、その年の分だけ */
  searchByWard: (ward: string, year?: number) =>
    `/search?ward=${encodeURIComponent(ward)}${
      year ? `&year=${year}` : ""
    }` as const,
  /** その種類の議案（請願・予算・賛否が分かれた議案など） */
  searchByKind: (kind: string) =>
    `/search?kind=${encodeURIComponent(kind)}` as const,
  /** 条件（言葉・テーマ・区・種類・結果・年）の全部に合う議案 */
  searchBy: (conditions: SearchConditions) =>
    `/search${searchQuery(conditions)}` as "/search" | `/search?${string}`,
  /** 条件を変えた結果（題と件数の行へ飛ぶ。すぐ下に「しぼる」の欄と結果がある） */
  searchFiltered: (conditions: SearchConditions) =>
    (searchQuery(conditions)
      ? `/search${searchQuery(conditions)}#${BILL_FILTERS_ANCHOR}`
      : "/search") as "/search" | `/search?${string}`,
  /** 探した結果のそのページ（結果の先頭へ飛ぶ） */
  searchPage: (
    conditions: SearchConditions,
    page: number,
    /** 1 ページ目で、畳んである続きも開いて出す */
    all = false
  ) =>
    `/search${searchQuery(conditions, {
      page: page > 1 ? page : undefined,
      all: all ? 1 : undefined,
    })}#results` as `/search${string}`,

  // ── その他 ────────────────────────────────────────
  /** これから変わること（議案の始まる日の一覧） */
  upcomingChanges: () => "/changes" as const,
  /** 市会のことば（よく出てくる言葉の説明） */
  words: () => "/words" as const,
  /** 市のお金（予算の図）。year は年度（西暦）。無しはいちばん新しい年度 */
  money: (year?: number) =>
    (year ? `/money?year=${year}` : "/money") as "/money" | `/money?${string}`,
  /** 「市のお金」の中の、使うお金の図・途中で変えた分・ほかの会計・決算 */
  moneyPart: (
    year: number,
    part: "spending" | "changes" | "accounts" | "settlement"
  ) => `/money?year=${year}#money-${part}` as const,
  /** 市の施設をまかせる相手。種類を付けると、その種類の一覧 */
  facilities: (kind?: string) =>
    (kind ? `/facilities?kind=${kind}` : "/facilities") as
      | "/facilities"
      | `/facilities?${string}`,
  facilitiesByWord: (word: string) =>
    `/facilities?q=${encodeURIComponent(word)}#${FACILITIES_LIST_ANCHOR}` as const,
  facilitiesOfWard: (ward: string) =>
    `/facilities?ward=${encodeURIComponent(ward)}` as const,
  /** 区ごとの、議案・市の施設・工事のまとめ */
  wards: (ward?: string) =>
    (ward ? `/wards?ward=${encodeURIComponent(ward)}` : "/wards") as
      | "/wards"
      | `/wards?${string}`,
  /** 「区のまとめ」の立体地図（畳んだ欄が開く） */
  wardMap: () => `/wards#${WARD_MAP_ANCHOR}` as const,
  /** 市の工事（市会で決めた契約）。kind は種類 */
  works: (kind?: string) =>
    (kind ? `/works?kind=${kind}` : "/works") as "/works" | `/works?${string}`,
  worksByWord: (word: string) =>
    `/works?q=${encodeURIComponent(word)}#${WORKS_LIST_ANCHOR}` as const,
  worksOfWard: (ward: string) =>
    `/works?ward=${encodeURIComponent(ward)}` as const,
  /** 「市の工事」の中の、その契約の行 */
  workOfBill: (billId: string) => `/works#${workAnchor(billId)}` as const,
  /** 立体で見られる市の建物と工事 */
  places: () => "/places" as const,
  /** 市全体の地図。その場所に印を付けて開く */
  placeOnMap: (placeId: string) =>
    `/places?${PLACE_PARAM}=${placeId}#${CITY_MAP_ANCHOR}` as const,
  /** 横浜市の全体の立体。区か場所を渡すと、そこから始める */
  city3d: (from: { ward?: string; place?: string } = {}) => {
    const query = new URLSearchParams(
      Object.entries(from).filter(([, value]) => value)
    ).toString();
    return `/places/city${query && `?${query}`}` as
      | "/places/city"
      | `/places/city?${string}`;
  },
  /** 議案のページの「まわりを、立体で見る」の欄 */
  placeOfBill: (billId: string) => `/bills/${billId}#${PLACE_ANCHOR}` as const,
  /** これまでの請願 */
  petitions: () => "/petitions" as const,
  /** テーマか結果（採択・不採択など）と、年（西暦）で絞った請願の一覧 */
  petitionsBy: (by: { tag?: string; result?: string; year?: number }) => {
    const params = new URLSearchParams(
      Object.entries(by).flatMap(([key, value]) =>
        value ? [[key, String(value)]] : []
      )
    );
    return `/petitions${params.size > 0 ? `?${params}` : ""}#${PETITIONS_LIST_ANCHOR}` as const;
  },
  /** 市会で議案になった条例の一覧 */
  ordinances: () => "/ordinances" as const,
  ordinancesByTag: (tagId: string) =>
    `/ordinances?tag=${encodeURIComponent(tagId)}#${ORDINANCES_LIST_ANCHOR}` as const,
  /** つくる・なくすなど、議案での扱いで絞った条例 */
  ordinancesByAction: (action: string) =>
    `/ordinances?action=${action}#${ORDINANCES_LIST_ANCHOR}` as const,
  ordinancesByWord: (word: string) =>
    `/ordinances?q=${encodeURIComponent(word)}#${ORDINANCES_LIST_ANCHOR}` as const,
  /** その条例の議案を、年の順に並べたもの */
  ordinance: (name: string) =>
    `/ordinances?name=${encodeURIComponent(name)}` as const,
  /** 会派ごとの賛否。session は定例会（無しはいちばん新しい回） */
  factions: (session?: string) =>
    (session
      ? `/factions?session=${encodeURIComponent(session)}`
      : "/factions") as "/factions" | `/factions?${string}`,
  /** しおりをはさんだ議案 */
  savedBills: () => "/saved" as const,
  faq: () => "/faq" as const,
  /** 英語・中国語・韓国語・やさしい日本語の案内 */
  languages: () => "/languages" as const,
  photoCredits: () => "/photo-credits" as const,
} as const;
