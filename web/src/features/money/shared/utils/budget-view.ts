/** 款の名前と額（円） */
export type BudgetRow = readonly [name: string, yen: number];
export type Budget = {
  fiscalYear: number;
  billId: string;
  total: number;
  spending: readonly BudgetRow[];
  income: readonly BudgetRow[];
  /** 年度の途中の補正予算（号の順） */
  changes: readonly BudgetChange[];
  /** 途中の号の結果か要約を待っていて、後の号をまだ出していないか */
  moreChanges: boolean;
  /** ほかの会計の当初予算（要約がそろっていなければ空） */
  accounts: readonly OtherAccount[];
  /** 決算（1 年間に実際に使ったお金）。市会で認定される前は null */
  settlement: Settlement | null;
};

export type Settlement = {
  billId: string;
  /** 使えることになっていた額（途中で変えた分と、前の年度から回した分も入れた予算） */
  planned: number;
  income: number;
  spent: number;
  /** 次の年度に回して使う分 */
  carried: number;
  /** 使わなかった分 */
  unused: number;
  spending: readonly BudgetRow[];
};

export type BudgetChange = {
  number: number;
  /** 増やした額（減らしたら負） */
  yen: number;
  /** 変えたあとの総額 */
  total: number;
  billId: string;
  title: string;
};

export type OtherAccount = {
  name: string;
  kind: "special" | "enterprise";
  yen: number;
  billId: string;
};

const OTHER_LABEL = "そのほか";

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
    label: OTHER_LABEL,
    note: "貸したお金の返済や、ためたお金の取りくずしなど",
    names: ["財産収入", "寄附金", "繰入金", "繰越金", "諸収入"],
  },
];

/** 款をまとめ、額の大きい順に並べる。知らない款は「そのほか」に入れる（新しい年度で局が変わっても、ページを落とさない） */
export function groupRows(
  rows: readonly BudgetRow[],
  defs: readonly GroupDef[],
  total: number
): BudgetGroup[] {
  const known = new Set(defs.flatMap((d) => d.names));
  const unknown = rows.map(([name]) => name).filter((n) => !known.has(n));
  const all = defs.some((d) => d.label === OTHER_LABEL)
    ? defs
    : [...defs, { label: OTHER_LABEL, note: "", names: [] }];
  return all
    .map((d) =>
      d.label === OTHER_LABEL ? { ...d, names: [...d.names, ...unknown] } : d
    )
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

/** 「9億5,733万円」（万より下は四捨五入） */
export function formatMan(yen: number): string {
  const man = Math.round(yen / 1e4);
  const oku = Math.floor(man / 1e4);
  const rest = man % 1e4;
  return `${oku > 0 ? `${oku.toLocaleString()}億` : ""}${rest > 0 ? `${rest.toLocaleString()}万` : ""}円`;
}

/** 「6,787,000,000円（約67億8,700万円）」。端数が無ければ（）は「約」なし */
export function formatYen(yen: number): string {
  return `${yen.toLocaleString()}円（${yen % 1e4 === 0 ? "" : "約"}${formatMan(yen)}）`;
}

export type SpentGroup = {
  label: string;
  /** 年度の初めの予算 */
  planned: number;
  spent: number;
};

/** 使ったお金を、予算の図と同じまとまりで、年度の初めの予算と並べる（使った額の大きい順） */
export function compareSpent(
  budget: Budget,
  settlement: Settlement
): SpentGroup[] {
  const planned = groupRows(budget.spending, SPENDING_GROUPS, budget.total);
  return groupRows(settlement.spending, SPENDING_GROUPS, settlement.spent).map(
    ({ label, yen }) => ({
      label,
      planned: planned.find((g) => g.label === label)?.yen ?? 0,
      spent: yen,
    })
  );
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

/** 「前の年度と」に続ける言葉：「の差 ＋122億円」「の差 −5,000万円」「ほぼ同じ」 */
export function formatDiff(yen: number): string {
  if (Math.abs(yen) < 5e7) return "ほぼ同じ";
  return `の差 ${yen > 0 ? "＋" : "−"}${formatOku(Math.abs(yen))}`;
}

/**
 * 前の年度の予算。表の分け方（款の名前）が変わった年度は、くらべられないので null
 */
export function comparableBudget(
  budgets: readonly Budget[],
  budget: Budget
): Budget | null {
  const before = budgets.find((b) => b.fiscalYear === budget.fiscalYear - 1);
  if (!before) return null;
  const names = (b: Budget) =>
    b.spending
      .map(([name]) => name)
      .sort()
      .join();
  return names(before) === names(budget) ? before : null;
}

export type GroupTrend = {
  label: string;
  /** 年度の古い順 */
  years: {
    fiscalYear: number;
    yen: number;
    /** 棒の高さ（この分野のいちばん多い年度を 100 とする） */
    percent: number;
    /** 表の分け方が変わって、すぐ前の年度とそのままは比べられないか */
    isNewTable: boolean;
  }[];
};

/** 分野ごとの、年度の初めの予算の移り変わり。いちばん新しい年度の額の大きい順 */
export function groupTrends(budgets: readonly Budget[]): GroupTrend[] {
  const sorted = [...budgets].sort((a, b) => a.fiscalYear - b.fiscalYear);
  const years = sorted.map((budget, i) => ({
    fiscalYear: budget.fiscalYear,
    isNewTable: i > 0 && comparableBudget(budgets, budget) === null,
    yen: new Map(
      groupRows(budget.spending, SPENDING_GROUPS, budget.total).map((g) => [
        g.label,
        g.yen,
      ])
    ),
  }));
  const newest = years.at(-1);
  if (!newest) return [];
  return [...newest.yen.keys()].map((label) => {
    const max = Math.max(...years.map((y) => y.yen.get(label) ?? 0));
    return {
      label,
      years: years.map(({ fiscalYear, isNewTable, yen }) => {
        const value = yen.get(label) ?? 0;
        return {
          fiscalYear,
          isNewTable,
          yen: value,
          percent: (value / max) * 100,
        };
      }),
    };
  });
}

type AccountDef = { name: string; label: string; note: string };
type AccountGroupDef = { label: string; accounts: readonly AccountDef[] };

/** ほかの会計のまとめ方と、ふだんの言葉での名前 */
export const ACCOUNT_GROUPS: readonly AccountGroupDef[] = [
  {
    label: "保険",
    accounts: [
      {
        name: "国民健康保険事業費会計",
        label: "国民健康保険",
        note: "自営業の人などが入る医療保険",
      },
      {
        name: "介護保険事業費会計",
        label: "介護保険",
        note: "介護が要るときのサービス",
      },
      {
        name: "後期高齢者医療事業費会計",
        label: "後期高齢者医療",
        note: "75歳以上の人などの医療保険",
      },
    ],
  },
  {
    label: "水道・乗り物・病院など",
    accounts: [
      { name: "水道事業会計", label: "水道", note: "飲み水を届ける" },
      {
        name: "下水道事業会計",
        label: "下水道",
        note: "使った水や雨水の処理",
      },
      {
        name: "高速鉄道事業会計",
        label: "市営地下鉄",
        note: "会計の名前は「高速鉄道事業」",
      },
      {
        name: "自動車事業会計",
        label: "市営バス",
        note: "会計の名前は「自動車事業」",
      },
      { name: "病院事業会計", label: "市立の病院", note: "市民病院など3つ" },
      {
        name: "工業用水道事業会計",
        label: "工業用の水道",
        note: "工場などで使う水",
      },
      {
        name: "埋立事業会計",
        label: "埋め立て",
        note: "埋め立てで借りたお金の返済や、管理など",
      },
    ],
  },
  {
    label: "まち・港・市場など",
    accounts: [
      { name: "港湾整備事業費会計", label: "港の整備", note: "ふ頭など" },
      {
        name: "市街地開発事業費会計",
        label: "まちの開発",
        note: "土地の区画整理や再開発",
      },
      {
        name: "みどり保全創造事業費会計",
        label: "緑を守り、増やす",
        note: "樹林地や農地など",
      },
      {
        name: "公共事業用地費会計",
        label: "公共事業の土地",
        note: "公共の事業に使う土地のお金",
      },
      {
        name: "中央と畜場費会計",
        label: "と畜場・食肉市場",
        note: "牛や豚の肉をあつかう所",
      },
      {
        name: "中央卸売市場費会計",
        label: "中央卸売市場",
        note: "魚や野菜などの市場",
      },
      { name: "新墓園事業費会計", label: "市の墓地", note: "墓園や納骨堂" },
      {
        name: "自動車駐車場事業費会計",
        label: "市の駐車場",
        note: "駐車場の運営など",
      },
      {
        name: "風力発電事業費会計",
        label: "風力発電",
        note: "市の風車の運営",
      },
    ],
  },
  {
    label: "支え合い",
    accounts: [
      {
        name: "母子父子寡婦福祉資金会計",
        label: "ひとり親の家庭などへの貸し付け",
        note: "学費などを貸す",
      },
      {
        name: "勤労者福祉共済事業費会計",
        label: "働く人の福祉共済",
        note: "中小企業で働く人の福利厚生",
      },
      {
        name: "公害被害者救済事業費会計",
        label: "公害の被害を受けた人の支え",
        note: "公害による健康被害の救済",
      },
    ],
  },
  {
    label: "返済",
    accounts: [
      {
        name: "市債金会計",
        label: "借りたお金の返済（まとめ）",
        note: "一般会計とほかの会計の分を、まとめて返す",
      },
    ],
  },
];

export type AccountGroup = {
  label: string;
  accounts: (OtherAccount & { label: string; note: string })[];
};

/** ほかの会計をまとめ、額の大きい順に並べる。知らない会計は、名前のまま最後に出す */
export function groupAccounts(
  accounts: readonly OtherAccount[]
): AccountGroup[] {
  const known = new Set(
    ACCOUNT_GROUPS.flatMap((g) => g.accounts.map((a) => a.name))
  );
  const rest = accounts.filter((a) => !known.has(a.name));
  return [
    ...ACCOUNT_GROUPS.map((group) => ({
      label: group.label,
      accounts: group.accounts.flatMap(({ name, label, note }) =>
        accounts
          .filter((a) => a.name === name)
          .map((a) => ({ ...a, label, note }))
      ),
    })),
    {
      label: OTHER_LABEL,
      accounts: rest.map((a) => ({ ...a, label: a.name, note: "" })),
    },
  ]
    .filter((g) => g.accounts.length > 0)
    .map((g) => ({
      ...g,
      accounts: g.accounts.sort((a, b) => b.yen - a.yen),
    }));
}

export type BudgetPlace = {
  fiscalYear: number;
  part: "spending" | "changes" | "accounts" | "settlement";
};

export function findBudgetPlace(
  budgets: readonly Budget[],
  billId: string
): BudgetPlace | null {
  const has = (rows: readonly { billId: string }[]) =>
    rows.some((r) => r.billId === billId);
  for (const { fiscalYear, ...budget } of budgets) {
    if (budget.billId === billId) return { fiscalYear, part: "spending" };
    if (has(budget.changes)) return { fiscalYear, part: "changes" };
    if (has(budget.accounts)) return { fiscalYear, part: "accounts" };
    if (budget.settlement?.billId === billId) {
      return { fiscalYear, part: "settlement" };
    }
  }
  return null;
}
