/** 款の名前と額（円） */
export type BudgetRow = readonly [name: string, yen: number];
export type Budget = {
  fiscalYear: number;
  billId: string;
  total: number;
  spending: readonly BudgetRow[];
  income: readonly BudgetRow[];
};

type GroupDef = { label: string; note: string; names: readonly string[] };

export type BudgetGroup = {
  label: string;
  note: string;
  yen: number;
  /** 予算全体を 1 万円としたときの額（円） */
  per10000: number;
  /** まとめた款（額の大きい順） */
  rows: BudgetRow[];
};

/**
 * 使うお金のまとめ方。市の「款」（局ごとの分け方）を、仕事の中身が近いものどうしでまとめる。
 * 局の名前は 2024 年度に変わったので、前と後の名前を両方入れる。
 */
export const SPENDING_GROUPS: readonly GroupDef[] = [
  {
    label: "子育て",
    note: "保育所や、子どもの手当など",
    names: ["こども青少年費"],
  },
  {
    label: "福祉・医療",
    note: "障害のある人や高齢の人の支え、生活保護、保健など",
    names: ["健康福祉費", "医療費"],
  },
  { label: "教育", note: "市立の学校など", names: ["教育費"] },
  {
    label: "まちづくり・道路・港",
    note: "道路や川、住まい、港の整備など",
    names: ["建築費", "都市整備費", "道路費", "河川費", "港湾費"],
  },
  {
    label: "環境・ごみ・公園",
    note: "ごみの収集や、公園・緑など",
    names: ["環境創造費", "みどり環境費", "資源循環費"],
  },
  {
    label: "経済・文化・スポーツ",
    note: "会社や店の支え、文化の施設など",
    names: ["経済費", "文化観光費", "にぎわいスポーツ文化費"],
  },
  { label: "消防", note: "火事や救急への対応", names: ["消防費"] },
  {
    label: "市役所・区役所など",
    note: "役所の仕事や市会のほか、令和6年度からはGREEN×EXPOや脱炭素の事業も",
    names: ["総務費", "市民費", "議会費"],
  },
  {
    label: "借りたお金の返済",
    note: "前に借りたお金と利子を返す分など",
    names: ["公債費"],
  },
  {
    label: "ほかの会計へ移すお金など",
    note: "国民健康保険や介護保険などの会計へ",
    names: ["諸支出金", "予備費"],
  },
];

/** 入ってくるお金のまとめ方 */
export const INCOME_GROUPS: readonly GroupDef[] = [
  { label: "市税", note: "市民や会社が市に納める税金", names: ["市税"] },
  {
    label: "国や県から",
    note: "使いみちが決まっているものと、市が自由に使えるものがあります",
    names: [
      "国庫支出金",
      "県支出金",
      "地方交付税",
      "地方譲与税",
      "利子割交付金",
      "配当割交付金",
      "株式等譲渡所得割交付金",
      "分離課税所得割交付金",
      "法人事業税交付金",
      "地方消費税交付金",
      "ゴルフ場利用税交付金",
      "環境性能割交付金",
      "軽油引取税交付金",
      "国有提供施設等所在市町村助成交付金",
      "地方特例交付金",
      "交通安全対策特別交付金",
    ],
  },
  {
    label: "市が借りるお金",
    note: "市債。何年もかけて返します",
    names: ["市債"],
  },
  {
    label: "使う人が払う料金など",
    note: "施設の使用料や、証明書の手数料など",
    names: ["使用料及び手数料", "分担金及び負担金"],
  },
  {
    label: "そのほか",
    note: "貸したお金の返済や、ためたお金の取りくずしなど",
    names: ["財産収入", "寄附金", "繰入金", "繰越金", "諸収入"],
  },
];

/** 款をまとめ、額の大きい順に並べる。知らない款があれば、黙って落とさずに止まる */
export function groupRows(
  rows: readonly BudgetRow[],
  defs: readonly GroupDef[],
  total: number
): BudgetGroup[] {
  const known = new Set(defs.flatMap((d) => d.names));
  const unknown = rows.filter(([name]) => !known.has(name));
  if (unknown.length > 0) {
    throw new Error(`まとめ方の無い款: ${unknown.map(([n]) => n).join("、")}`);
  }
  return defs
    .map(({ label, note, names }) => {
      const own = rows
        .filter(([name]) => names.includes(name))
        .sort((a, b) => b[1] - a[1]);
      const yen = own.reduce((sum, [, y]) => sum + y, 0);
      return {
        label,
        note,
        yen,
        per10000: Math.round((yen / total) * 10000),
        rows: own,
      };
    })
    .filter((g) => g.yen > 0)
    .sort((a, b) => b.yen - a.yen);
}

/** 「2兆993億円」「4,226億円」。1 億円より少ないときは「約5,000万円」のように万円で */
export function formatOku(yen: number): string {
  if (yen < 1e8) {
    const man = Math.round(yen / 1e4);
    return man > 0 ? `${man.toLocaleString()}万円` : "1万円未満";
  }
  const oku = Math.round(yen / 1e8);
  const cho = Math.floor(oku / 10000);
  const rest = oku % 10000;
  if (cho === 0) return `${oku.toLocaleString()}億円`;
  return `${cho}兆${rest > 0 ? `${rest.toLocaleString()}億` : ""}円`;
}

/** 「令和8年度」 */
export const fiscalYearName = (fiscalYear: number): string =>
  `令和${fiscalYear === 2019 ? "元" : fiscalYear - 2018}年度`;

/** URL の year。予算のある年度だけを受け付け、無ければいちばん新しい年度 */
export const pickBudget = (
  budgets: readonly Budget[],
  value: string | undefined
): Budget =>
  budgets.find((b) => String(b.fiscalYear) === value) ??
  budgets.reduce((a, b) => (b.fiscalYear > a.fiscalYear ? b : a));
