/**
 * 市会で決めた工事などの契約を、詳しい要約（hard）からまとめる。
 * 契約のあとで金額や期限が変わったもの（契約の変更の議案と、専決処分の報告）を順にたどり、
 * いまの金額と期限にする。
 *
 *   pnpm --filter @mirai-gikai/yokohama-data build-contracts
 *
 * 書き出し先：data/yokohama/contracts.json（サイトの「市の工事」の元）。
 * 会期の取り込みと、要約の bot が、そのたびに作り直す。
 */
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { repoRoot } from "./bill-starts";
import { isDecided, parseYen } from "./budgets";
import {
  buildSyncPayload,
  type ContentFile,
  readContentFiles,
  readSessions,
  uuidV5,
} from "./build-sync";
import type { ScrapedSession } from "./types";

export type ContractChange = {
  /** 変えたことが書かれている議案・報告 */
  billId: string;
  /** 変えたあとの額 */
  yen: number;
  /** 変えたあとの期限（YYYY-MM-DD） */
  until: string | null;
};

export type Contract = {
  billId: string;
  /** 議案の名前から「契約の締結」などを除いたもの */
  name: string;
  /** やさしい題名（normal の要約の題） */
  title: string;
  /** 決めたときの額 */
  yen: number;
  /** 決めたときの期限（YYYY-MM-DD）。日付が決まっていなければ null */
  until: string | null;
  /** 設計から（多くは建てたあとの運営や手入れまで）まとめてまかせる契約（PFI）か */
  longTerm: boolean;
  /** 新しいものが後 */
  changes: ContractChange[];
};

const YEN = "\\d[\\d,兆億万千]*円";
const DATE = "令和(?:元|\\d+)年\\d+月\\d+日";

const isoDate = (text: string): string => {
  const [, y, m, d] =
    /令和(元|\d+)年(\d+)月(\d+)日/.exec(text) ??
    (() => {
      throw new Error(`日付が読めません: ${text}`);
    })();
  const year = 2018 + (y === "元" ? 1 : Number(y));
  return `${year}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
};

/** 名前をくらべるための形（「（建築工事）請負契約の締結」の「請負契約」から後ろを落とす） */
export const contractKey = (name: string): string =>
  name
    .normalize("NFKC")
    // 異体字を選ぶ見えない文字（逗󠄀子など）
    .replace(/[\u{E0100}-\u{E01EF}]/gu, "")
    .replace(/\s/g, "")
    .replace(/[―‐−–]/g, "-")
    .replace(/(?:請負|委託)?契約(?:の(?:締結|一部変更|変更).*)?$/, "");

/** 契約を結ぶ議案か（監査を頼む契約は、工事などではないので入れない） */
export const isContractBill = (name: string): boolean =>
  /契約の締結$/.test(name.normalize("NFKC").trim()) &&
  !/監査|変更契約/.test(name);

/** 結ぶ契約の額と期限を読む */
export function readContract(
  content: string
): Pick<Contract, "yen" | "until" | "longTerm"> {
  const text = content.normalize("NFKC").replaceAll("*", "");
  const longTerm = /民間資金等の活用|PFI/.test(text);
  // 「金額は6億円以上なので市会にかける」のような文より、「契約金額」を先に見る
  const yenAfter = (word: string) =>
    new RegExp(`(?:${word})[^\\d\\n]{0,12}(${YEN})`).exec(text);
  const yen = yenAfter("契約金額|委託金額") ?? yenAfter("金額");
  const until =
    new RegExp(
      `(?:期限|工期|契約期間|事業期間|期間|契約の終期)[^\\n]{0,40}?(${DATE})(?!から|議決)`
    ).exec(text) ?? new RegExp(`(${DATE})まで`).exec(text);
  if (!yen) throw new Error("契約の額が読めません");
  // 「業務が終わる日まで」のように、日付の無い契約がある
  if (!until && !/終わる日まで|完了する日まで/.test(text)) {
    throw new Error("契約の期限が読めません");
  }
  return {
    yen: parseYen(yen[1]),
    until: until && isoDate(until[1]),
    longTerm,
  };
}

type Found = {
  /** 契約の名前。表に書かれていなければ null（前の額で見つける） */
  key: string | null;
  /** 変える前と後の額。期限だけの変更で、額が書かれていなければ null */
  before: number | null;
  yen: number | null;
  until: string | null;
};

/** 契約の変更の議案（1 件）から、変える前と後の額・後の期限を読む */
export function readChangeBill(name: string, content: string): Found {
  const text = content.normalize("NFKC").replaceAll("*", "");
  const rows = text.split("\n").filter((line) => line.startsWith("|"));
  /** 「| 契約金額 | 前 | 後 |」の行か、「| 変更前… | 前 |」「| 変更後… | 後 |」の 2 行 */
  const pair = (label: RegExp, value: string): [string, string] | null => {
    const cell = new RegExp(`^${value}`);
    const valuesOf = (row: string) =>
      row
        .split("|")
        .slice(2, -1)
        .flatMap((c) => cell.exec(c.trim())?.[0] ?? []);
    for (const row of rows.filter((r) => label.test(r.split("|")[1]))) {
      const [before, after] = valuesOf(row);
      if (after) return [before, after];
    }
    const one = (head: string) =>
      rows.filter((r) => r.split("|")[1].includes(head)).flatMap(valuesOf)[0];
    const [before, after] = [one("変更前"), one("変更後")];
    return before && after ? [before, after] : null;
  };
  const inText = (value: string): [string, string] | null => {
    const m = new RegExp(`(${value})(?:から|を|\\s*→\\s*)(${value})`).exec(
      text
    );
    return m && [m[1], m[2]];
  };
  const yen = pair(/金額/, YEN) ?? inText(YEN);
  const until = pair(/期限|期間/, DATE) ?? inText(DATE);
  if (!yen && !until) throw new Error("変更の前と後が読めません");
  return {
    key: contractKey(name),
    before: yen && parseYen(yen[0]),
    yen: yen && parseYen(yen[1]),
    until: until && isoDate(until[1]),
  };
}

type Table = { head: string[]; body: string[][] };

const tablesOf = (text: string): Table[] =>
  (text.match(/(?:^\|.*(?:\n|$))+/gm) ?? []).map((block) => {
    const [head, , ...body] = block
      .trim()
      .split("\n")
      .map((line) =>
        line
          .split("|")
          .slice(1, -1)
          .map((cell) => cell.trim())
      );
    return { head, body };
  });

const amountsIn = (text: string): number[] =>
  (text.match(new RegExp(`${YEN}(?!の?[増減])`, "g")) ?? []).map(parseYen);

const lastDateIn = (text: string): string | null => {
  // 「（令和5年6月1日議決）」は、期限ではない
  const dates = text
    .replace(new RegExp(`${DATE}(?:の)?(?:議決|専決)`, "g"), "")
    .match(new RegExp(DATE, "g"));
  return dates ? isoDate(dates[dates.length - 1]) : null;
};

/** 「項目」の列があり、契約を横に並べた表（1 件だけの表も） */
function readItemTable({ head, body }: Table): Found[] {
  return head.slice(1).flatMap((title, i): Found[] => {
    const cellOf = (label: RegExp) =>
      body.find(([item]) => label.test(item))?.[i + 1] ?? "";
    const name = /契約$/.test(title) ? title : cellOf(/^契約名$/);
    const [before, after] = [
      ...amountsIn(cellOf(/^変更前の契約金額/)),
      ...amountsIn(cellOf(/^変更後の契約金額/)),
      ...amountsIn(cellOf(/^契約金額/)),
    ];
    const until = lastDateIn(cellOf(/期限|期間/));
    if (!name || (before === undefined && !until)) return [];
    return [
      {
        key: contractKey(name),
        before: before ?? null,
        yen: after ?? before ?? null,
        until,
      },
    ];
  });
}

/** 「時点｜契約金額｜完成期限」と、古いものから順に書いた表。最後の 2 行が、前と後 */
function readHistoryTable({ head, body }: Table): Found[] {
  const yenAt = head.findIndex((h) => h.includes("金額"));
  const untilAt = head.findIndex((h) => h.includes("期限"));
  const [before, after] = body.slice(-2);
  if (!after || yenAt < 0) return [];
  return [
    {
      key: null,
      before: amountsIn(before[yenAt])[0] ?? null,
      yen: amountsIn(after[yenAt])[0] ?? null,
      until: lastDateIn(after[untilAt] ?? ""),
    },
  ];
}

/** 専決処分の報告（何件かまとめて）の表から、契約ごとの変更を読む */
export function readChangeReport(content: string): Found[] {
  const text = content.normalize("NFKC").replaceAll("*", "");
  const found: Found[] = [];
  /** 期限の変更を、表の下の箇条書きに分けて書いた報告がある */
  const below = new Map(
    [
      ...text.matchAll(
        new RegExp(`^- (.+?):${DATE}(?:から|\\s*→\\s*)(${DATE})`, "gm")
      ),
    ].map((m) => [contractKey(m[1]), isoDate(m[2])])
  );
  const tables = tablesOf(text);
  const isHistory = ({ head }: Table) => /^時[点期]$/.test(head[0]);
  for (const table of tables.filter((t) => !isHistory(t))) {
    const { head, body } = table;
    if (head[0] === "項目") {
      found.push(...readItemTable(table));
      continue;
    }
    // 増えた額や、議決のときの額だけの表は、変更の前と後ではない
    if (!head.some((h) => /変更[前後]|^契約金額$/.test(h))) continue;
    for (const cells of body) {
      const pick = (skip: RegExp) =>
        cells.filter((_, i) => !skip.test(head[i] ?? "")).join(" | ");
      const at = cells.findIndex((cell) => /契約$/.test(cell));
      const amounts = amountsIn(pick(/増|差|理由|^議決/));
      // 理由の中の日付や、専決・議決の日は、期限ではない
      const until = lastDateIn(pick(/理由|年月日|専決日|議決日?|相手/));
      const last = found.at(-1);
      const same = cells[head.findIndex((h) => /^契約/.test(h))] === "同上";
      if (same && last && !amounts[0]) {
        // 1 つの契約の額と期限を、2 行に分けた表
        last.until = until ?? last.until;
        continue;
      }
      const key =
        at >= 0 ? contractKey(cells[at]) : same && last ? last.key : null;
      // 名前の無い行（「その12」だけなど）は、前と後の額がそろっているものだけ
      if (key ? !amounts[0] && !until : !amounts[1]) continue;
      found.push({
        key,
        before: amounts[0] ?? null,
        // 期限だけの変更では、額は 1 つしか書かれない
        yen: amounts[1] ?? amounts[0] ?? null,
        until: (key && below.get(key)) ?? until,
      });
    }
  }
  // これまでの移り変わりの表は、同じ変更を別の表で読んでいれば使わない
  for (const change of tables.filter(isHistory).flatMap(readHistoryTable)) {
    if (!found.some((f) => f.before === change.before && f.yen === change.yen))
      found.push(change);
  }
  return found;
}

/** 令和元年より前に結んだなどで、契約を結ぶ議案が無いもの。変更の報告に出てきても知らせない */
const UNLISTED: readonly RegExp[] = [
  /^市場小学校けやき分校新築工事/,
  /^日吉台小学校第二方面校/,
  /^寿町住宅/,
  /^高速横浜環状北西線/,
  /^市道西戸部第560号線/,
  /^末吉橋\(鶴見川\)架替工事\(下部工\)/,
  /^港南公会堂/,
  // はじめは 6 億円未満で、市会にかからなかった
  /^小柴自然公園3期エリア/,
];

const onlyOne = <T>(items: T[]): T | undefined =>
  items.length === 1 ? items[0] : undefined;

/** 期限が早い順。notes には、変更が読めなかった・つながらなかった所を入れる（黙って古い額のままにしないため） */
export function buildContracts(
  sessions: ScrapedSession[],
  contentFiles: ContentFile[]
): { contracts: Contract[]; notes: string[] } {
  const { contents } = buildSyncPayload(sessions, contentFiles);
  const billIdOf = new Map(contents.map((c) => [c.id, c.bill_id]));
  const fileOf = new Map(
    contentFiles.map((f) => [`${f.slug}:${f.billNumber}:${f.level}`, f])
  );
  const contracts = new Map<string, Contract>();
  const notes: string[] = [];
  // 臨時会は番号だけでは順が分からないので、いちばん早い提出日で並べる
  const firstDay = ({ bills }: ScrapedSession) =>
    bills.flatMap((b) => b.submittedOn ?? []).sort()[0] ?? "9999";
  const ordered = [...sessions].sort((a, b) =>
    firstDay(a).localeCompare(firstDay(b))
  );
  const bills = ordered.flatMap(({ slug, bills }) =>
    bills.flatMap((bill) => {
      const key = `${slug}:${bill.billNumber}`;
      const hard = fileOf.get(`${key}:hard`);
      const billId = billIdOf.get(uuidV5(`content:${key}:hard`));
      if (bill.kind !== "bill" || !isDecided(bill.result)) return [];
      if (!hard || !billId || !bill.name.includes("契約")) return [];
      const title = fileOf.get(`${key}:normal`)?.title ?? hard.title;
      return [
        { key, slug, name: bill.name, content: hard.content, title, billId },
      ];
    })
  );
  const apply = (at: string, billId: string, found: Found) => {
    const contract = found.key
      ? contracts.get(found.key)
      : onlyOne(
          [...contracts.values()].filter(
            (c) => (c.changes.at(-1) ?? c).yen === found.before
          )
        );
    if (!contract) {
      const { key } = found;
      if (!key || !UNLISTED.some((name) => name.test(key)))
        notes.push(
          `${at} ${found.key ?? found.before}: どの契約の変更か分かりません`
        );
      return;
    }
    const last = contract.changes.at(-1) ?? contract;
    const yen = found.yen ?? last.yen;
    const until = found.until ?? last.until;
    const note = (text: string) =>
      notes.push(`${at} ${contract.name}: ${text}`);
    if (found.before !== null && last.yen !== found.before) {
      note(`前の額がつながりません（${last.yen} → ${found.before}）`);
    }
    if (yen === last.yen && until === last.until) {
      note("額も期限も変わっていません");
    }
    // 市会で決めた変更なら、期限が早まることもある（報告で早まるのは、日付の読み違いを疑う）
    if (at.includes("市報") && last.until && until && until < last.until) {
      note(`期限が早まっています（${last.until} → ${until}）`);
    }
    contract.changes.push({ billId, yen, until });
  };
  for (const slug of new Set(bills.map((b) => b.slug))) {
    const here = bills.filter((b) => b.slug === slug);
    // 同じ会期の中では、市長が先に変えて報告したもの・結ぶ議案・変える議案の順
    for (const [step, pick] of [
      ["report", (n: string) => /変更契約の締結/.test(n)],
      ["new", isContractBill],
      ["change", (n: string) => /契約の(?:一部)?変更$/.test(n)],
    ] as const) {
      for (const b of here.filter((b) => pick(b.name.normalize("NFKC")))) {
        try {
          if (step === "new") {
            contracts.set(contractKey(b.name), {
              billId: b.billId,
              name: contractKey(b.name),
              title: b.title,
              ...readContract(b.content),
              changes: [],
            });
          } else if (step === "change") {
            // 令和元年より前に結んだ契約は、元の議案が無いので載せない
            if (!contracts.has(contractKey(b.name))) continue;
            apply(b.key, b.billId, readChangeBill(b.name, b.content));
          } else {
            const changes = readChangeReport(b.content);
            if (changes.length === 0)
              throw new Error("変更が 1 件も読めません");
            for (const found of changes) apply(b.key, b.billId, found);
          }
        } catch (e) {
          // 1 件が読めなくても、ほかの契約は新しくする
          notes.push(`${b.key}: ${(e as Error).message}`);
        }
      }
    }
  }
  const untilOf = (c: Contract) => (c.changes.at(-1) ?? c).until ?? "9999";
  return {
    contracts: [...contracts.values()].sort((a, b) =>
      untilOf(a).localeCompare(untilOf(b))
    ),
    notes,
  };
}

export const contractsPath = path.join(
  repoRoot,
  "data/yokohama/contracts.json"
);

export async function buildContractsFromRepo() {
  return buildContracts(
    await readSessions(path.join(repoRoot, "data/yokohama/sessions")),
    await readContentFiles(path.join(repoRoot, "data/yokohama/contents"))
  );
}

/** 作り直して書き、ひとことを返す */
export async function writeContracts(): Promise<string> {
  const { contracts, notes } = await buildContractsFromRepo();
  const lines = contracts.map((c) => JSON.stringify(c));
  await writeFile(contractsPath, `[\n${lines.join(",\n")}\n]\n`);
  return [
    `市の契約: ${contracts.length} 件`,
    ...notes.map((note) => `  見直し: ${note}`),
  ].join("\n");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log(await writeContracts());
}
