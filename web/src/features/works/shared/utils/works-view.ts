/** 市会で決めた工事などの契約（data/yokohama/contracts.json の 1 件） */
export type Contract = {
  billId: string;
  /** 議案の名前から「契約の締結」などを除いたもの */
  name: string;
  /** やさしい題名（議案のページの題） */
  title: string;
  /** 決めたときの額（円） */
  yen: number;
  /** 決めたときの期限（YYYY-MM-DD）。日付が決まっていなければ null */
  until: string | null;
  /** 設計や運営までまとめてまかせる契約か */
  longTerm: boolean;
  /** あとで変えたもの（新しいものが後） */
  changes: readonly ContractChange[];
};

export type ContractChange = {
  billId: string;
  yen: number;
  until: string | null;
};

export type WorkKind =
  | "school"
  | "road"
  | "town"
  | "port"
  | "home"
  | "waste"
  | "rescue"
  | "welfare"
  | "culture"
  | "market"
  | "other";

/** 種類の名前と、議案の名前のどの言葉で見分けるか（上から順に見る） */
export const WORK_KINDS: readonly {
  kind: WorkKind;
  label: string;
  test: RegExp;
}[] = [
  { kind: "town", label: "土地の整備", test: /区画整理/ },
  { kind: "rescue", label: "消防", test: /消防/ },
  { kind: "market", label: "市場", test: /卸売市場/ },
  { kind: "school", label: "学校", test: /学校/ },
  { kind: "home", label: "市営住宅", test: /住宅/ },
  {
    kind: "waste",
    label: "ごみの施設",
    test: /(?:鶴見|金沢|保土ケ谷|都筑|旭)工場|輸送事務所/,
  },
  { kind: "port", label: "港", test: /ふ頭/ },
  {
    kind: "welfare",
    label: "福祉・斎場",
    test: /児童相談所|ケアプラザ|学園|斎場/,
  },
  {
    kind: "culture",
    label: "文化・スポーツ・公園",
    test: /美術館|ホール|能楽堂|会館|タワー|文化センター|スポーツ|公園|プール/,
  },
  { kind: "road", label: "道路・橋・駅前", test: /道路|橋|号線|駅前/ },
];

const OTHER = { kind: "other", label: "そのほか" } as const;

export const workKindOf = (name: string): WorkKind =>
  WORK_KINDS.find(({ test }) => test.test(name))?.kind ?? OTHER.kind;

export const workKindLabel = (kind: WorkKind): string =>
  WORK_KINDS.find((k) => k.kind === kind)?.label ?? OTHER.label;

/** URL の kind。工事のある種類だけを受け付ける */
export const pickWorkKind = (
  works: readonly Work[],
  value: string | undefined
): WorkKind | undefined => works.find((w) => w.kind === value)?.kind;

export type Work = {
  billId: string;
  title: string;
  /** 議案の名前。言葉で探すときに見る */
  name: string;
  kind: WorkKind;
  /** いまの額（あとで変えていれば、変えたあとの額） */
  yen: number;
  /** いまの期限 */
  until: string | null;
  longTerm: boolean;
  /** 決めたときから変わっていれば、決めたときの額 */
  firstYen: number | null;
  /** 決めたときから変わっていれば、決めたときの期限 */
  firstUntil: string | null;
};

/**
 * 一覧に出す短い題。議案の題の「〜の契約を結ぶ」や「（26億8,400万円）」を落とす
 * （額は最新のものを別に出すので、題の中の古い額と食い違わないように）
 */
export function workTitle(title: string): string {
  return title
    .replace(/（約?[\d０-９][\d０-９,，]*[^（）]*円）$/, "")
    .replace(/を、約?[\d,億万]+円で.*$/, "")
    .replace(/の契約(?:を結ぶ)?(?:議案)?$/, "")
    .replace(/(?:を頼む|を、.+に頼む)契約を結ぶ$/, "")
    .replace(/(つくる|管理する|する)契約(?:を結ぶ)?$/, "$1");
}

export function toWork(contract: Contract): Work {
  const { billId, title, name, longTerm, changes } = contract;
  const now = changes[changes.length - 1] ?? contract;
  return {
    billId,
    title: workTitle(title),
    name,
    // 議案の名前で分からなければ、やさしい題で見る
    kind:
      workKindOf(name) === OTHER.kind ? workKindOf(title) : workKindOf(name),
    yen: now.yen,
    until: now.until,
    longTerm,
    firstYen: now.yen === contract.yen ? null : contract.yen,
    firstUntil: now.until === contract.until ? null : contract.until,
  };
}

/** 打った言葉（normalizeSearchQuery でそろえたもの）が、題か議案の名前に全部入っている契約 */
export function searchWorks(works: readonly Work[], query: string): Work[] {
  const flat = (text: string) => text.normalize("NFKC").toLowerCase();
  const terms = flat(query).split(" ").filter(Boolean);
  if (terms.length === 0) return [];
  return works.filter(({ title, name }) => {
    const text = flat(`${title}\n${name}`);
    return terms.every((term) => text.includes(term));
  });
}

/** 期限がまだの工事・過ぎた工事・まとめてまかせる契約に分ける（期限の早い順のまま。過ぎたものは新しい順） */
export function splitWorks(works: readonly Work[], today: string) {
  const plain = works.filter((w) => !w.longTerm);
  return {
    ongoing: plain.filter((w) => w.until === null || w.until >= today),
    past: works.filter((w) => w.until !== null && w.until < today).reverse(),
    longTerm: works.filter(
      (w) => w.longTerm && (w.until === null || w.until >= today)
    ),
  };
}

/** 期限の年ごとに分ける（並びはそのまま）。日付の無いものは year が null */
export function groupByYear(
  works: readonly Work[]
): { year: number | null; works: Work[] }[] {
  const groups: { year: number | null; works: Work[] }[] = [];
  for (const work of works) {
    const year = work.until ? Number(work.until.slice(0, 4)) : null;
    const group = groups.find((g) => g.year === year);
    if (group) group.works.push(work);
    else groups.push({ year, works: [work] });
  }
  return groups;
}

export type DeadlineYear = { year: number; ahead: number; past: number };

/** 期限の年ごとの、これからと過ぎたものの数。間の空いた年も 0 で入れる（日付の無いものは数えない） */
export function deadlineYears(
  ongoing: readonly Pick<Work, "until">[],
  past: readonly Pick<Work, "until">[]
): DeadlineYear[] {
  const yearsOf = (works: readonly Pick<Work, "until">[]) =>
    works.flatMap(({ until }) => (until ? [Number(until.slice(0, 4))] : []));
  const [aheadYears, pastYears] = [yearsOf(ongoing), yearsOf(past)];
  const all = [...aheadYears, ...pastYears];
  if (all.length === 0) return [];
  const first = Math.min(...all);
  const countIn = (years: readonly number[], year: number) =>
    years.filter((y) => y === year).length;
  return Array.from({ length: Math.max(...all) - first + 1 }, (_, i) => ({
    year: first + i,
    ahead: countIn(aheadYears, first + i),
    past: countIn(pastYears, first + i),
  }));
}

export type KindTotal = {
  kind: WorkKind;
  label: string;
  count: number;
  yen: number;
};

/** 種類ごとの件数と額の和（額の大きい順） */
export function totalByKind(works: readonly Work[]): KindTotal[] {
  return [...WORK_KINDS, OTHER]
    .map(({ kind, label }) => {
      const own = works.filter((w) => w.kind === kind);
      return {
        kind,
        label,
        count: own.length,
        yen: own.reduce((sum, w) => sum + w.yen, 0),
      };
    })
    .filter(({ count }) => count > 0)
    .sort((a, b) => b.yen - a.yen);
}

/** 期限までの長さ：「あと約1年3か月」「今月が期限」。過ぎていれば null */
export function describeRemaining(until: string, today: string): string | null {
  if (until < today) return null;
  if (until === today) return "きょうが期限";
  const [y, m] = until.split("-").map(Number);
  const [ty, tm] = today.split("-").map(Number);
  const months = (y - ty) * 12 + m - tm;
  if (months === 0) return "今月が期限";
  const years = Math.floor(months / 12);
  const rest = months % 12;
  return `あと約${years > 0 ? `${years}年` : ""}${rest > 0 ? `${rest}か月` : ""}`;
}

/** その議案（結ぶ・変える議案）が扱う契約の全部 */
export const contractsOfBill = (
  contracts: readonly Contract[],
  billId: string
): Contract[] =>
  contracts.filter(
    (c) => c.billId === billId || c.changes.some((ch) => ch.billId === billId)
  );

/** その議案（結ぶ・変える議案）の契約。いくつもの契約の変更をまとめた報告なら null */
export function findContract(
  contracts: readonly Contract[],
  billId: string
): Contract | null {
  const found = contractsOfBill(contracts, billId);
  return found.length === 1 ? found[0] : null;
}
