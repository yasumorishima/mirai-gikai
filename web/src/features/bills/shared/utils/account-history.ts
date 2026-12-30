type AccountKind = "budget" | "extra" | "settlement";

type AccountBill = {
  /** 会計の名前（「一般会計」「下水道事業会計」） */
  account: string;
  kind: AccountKind;
  /** 年度（西暦） */
  year: number;
  /** 補正予算の「第2号」の 2 */
  round: number;
};

const NAME =
  /^(令和|平成)(元|\d+)年度横浜市(.+?)(?:会計)?(?:(予算)|補正予算\(第(\d+)号\)|歳入歳出決算|決算報告書その他財務(?:諸表)?)(?:についての専決処分報告)?$/;

/** 予算・補正予算・決算の議案の名前から、会計と年度を読む（ほかの議案は null） */
export function accountOf(name: string): AccountBill | null {
  const m = name.normalize("NFKC").replace(/\s+/g, "").match(NAME);
  if (!m) return null;
  const [, era, n, account, budget, round] = m;
  return {
    account: `${account}会計`,
    kind: budget ? "budget" : round ? "extra" : "settlement",
    year: (era === "令和" ? 2018 : 1988) + (n === "元" ? 1 : Number(n)),
    round: Number(round ?? 0),
  };
}

const KIND_LABEL: Record<AccountKind, string> = {
  budget: "予算",
  extra: "補正予算",
  settlement: "決算",
};
const ORDER: Record<AccountKind, number> = {
  budget: 0,
  extra: 1,
  settlement: 2,
};

const eraYear = (year: number) =>
  year >= 2019
    ? `令和${year === 2019 ? "元" : year - 2018}年度`
    : `平成${year - 1988}年度`;

export type AccountLink = { id: string; label: string };
export type AccountHistory = {
  account: string;
  /** 同じ年度の、ほかの予算・補正予算・決算（年度の中の順） */
  sameYear: AccountLink[];
  /** ほかの年度の、同じ種類のもの（新しい年度から）。補正予算のページでは、その年度の初めの予算 */
  otherYears: AccountLink[];
  sameYearLabel: string;
  otherYearsLabel: string;
};

/** 同じ会計の、ほかの予算・決算の議案。予算・決算の議案でない・ほかに無いときは null */
export function buildAccountHistory(
  current: { id: string; name: string },
  bills: readonly { id: string; name: string }[]
): AccountHistory | null {
  const here = accountOf(current.name);
  if (!here) return null;
  const others = bills.flatMap((bill) => {
    const found = bill.id === current.id ? null : accountOf(bill.name);
    return found?.account === here.account ? [{ ...found, id: bill.id }] : [];
  });
  const shownKind = here.kind === "extra" ? "budget" : here.kind;
  const sameYear = others
    .filter((b) => b.year === here.year)
    .sort((a, b) => ORDER[a.kind] - ORDER[b.kind] || a.round - b.round)
    .map((b) => ({
      id: b.id,
      label: `${KIND_LABEL[b.kind]}${b.kind === "extra" ? `（第${b.round}号）` : ""}`,
    }));
  const otherYears = others
    .filter((b) => b.kind === shownKind && b.year !== here.year)
    .sort((a, b) => b.year - a.year)
    .map((b) => ({ id: b.id, label: eraYear(b.year) }));
  if (sameYear.length + otherYears.length === 0) return null;
  return {
    account: here.account,
    sameYear,
    otherYears,
    sameYearLabel: `${eraYear(here.year)}の、ほかの議案`,
    otherYearsLabel: `ほかの年度の${KIND_LABEL[shownKind]}`,
  };
}
