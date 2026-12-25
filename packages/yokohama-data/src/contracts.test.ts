import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import {
  buildContractsFromRepo,
  type Contract,
  contractKey,
  contractsPath,
  isContractBill,
  readChangeBill,
  readChangeReport,
  readContract,
} from "./contracts";

describe("contractKey", () => {
  it("結ぶ議案と変える議案の名前が、同じ鍵になる", () => {
    const key = contractKey("新本牧ふ頭建設工事（その10）請負契約の締結");
    expect(
      contractKey("新本牧ふ頭建設工事（その１０）請負契約の一部変更")
    ).toBe(key);
    expect(key).toBe("新本牧ふ頭建設工事(その10)");
  });
});

describe("isContractBill", () => {
  it.each([
    ["都岡小学校建替工事請負契約の締結", true],
    ["包括外部監査契約の締結", false],
    ["都岡小学校建替工事請負契約の変更", false],
    ["変更契約の締結についての専決処分報告", false],
  ])("%s → %s", (name, expected) => {
    expect(isContractBill(name)).toBe(expected);
  });
});

describe("readContract", () => {
  it("額と期限を読む", () => {
    expect(
      readContract(
        "- **契約金額**：12億3,400万円\n- **完成の期限**：令和9年3月31日"
      )
    ).toEqual({ yen: 1_234_000_000, until: "2027-03-31", longTerm: false });
  });

  it("日付の無い期限は null、額が無ければ止まる", () => {
    expect(readContract("契約金額：10億円\n期間：業務が終わる日まで")).toEqual({
      yen: 1_000_000_000,
      until: null,
      longTerm: false,
    });
    expect(() => readContract("期限：令和9年3月31日")).toThrow("額");
  });
});

describe("readContract（紛らわしい言葉）", () => {
  it("市会にかける基準の額や、維持管理という言葉に惑わされない", () => {
    expect(
      readContract(
        "金額は6億円以上なので市会にかけます。維持管理しやすくする工事です。\n契約金額：10億円\n完成期限：令和9年3月31日"
      )
    ).toEqual({ yen: 1_000_000_000, until: "2027-03-31", longTerm: false });
  });
});

describe("readChangeBill", () => {
  it("期限だけを変える文", () => {
    expect(
      readChangeBill(
        "護岸の工事請負契約の変更",
        "完成期限の令和9年3月31日を令和9年6月30日に改めます。"
      )
    ).toMatchObject({ yen: null, until: "2027-06-30" });
  });

  it("前と後の列がある表", () => {
    expect(
      readChangeBill(
        "都岡小学校建替工事請負契約の変更",
        `| 項目 | 変更前 | 変更後 |
|---|---|---|
| 契約金額 | 10億円 | 11億円 |
| 完成期限 | 令和9年3月31日 | 令和9年6月30日 |`
      )
    ).toMatchObject({ yen: 1_100_000_000, until: "2027-06-30" });
  });
});

describe("readChangeReport", () => {
  it("額より前の日付（契約を結んだ日）は、期限にしない", () => {
    expect(
      readChangeReport(
        "| 契約 | 相手方 | 議決 | 変更前の契約金額 | 変更後の契約金額 | 増額 |\n|---|---|---|---|---|---|\n| 塔の改修工事請負契約 | 甲社 | 令和元年9月20日 | 1,100,000,000円 | 1,102,200,000円 | 2,200,000円 |"
      )
    ).toEqual([
      {
        key: contractKey("塔の改修工事請負契約"),
        before: 1_100_000_000,
        yen: 1_102_200_000,
        until: null,
      },
    ]);
  });

  it("額の後ろの期限を読む", () => {
    expect(
      readChangeReport(
        "| 専決日 | 契約名 | 相手方 | 契約金額（変更前 → 変更後） | 完成期限 |\n|---|---|---|---|---|\n| 令和3年8月3日 | 護岸の工事請負契約 | 乙社 | 2,047,100,000円 → 2,044,407,200円 | 令和3年12月28日 → 令和4年3月31日 |"
      )[0]
    ).toMatchObject({ yen: 2_044_407_200, until: "2022-03-31" });
  });
});

describe("readChangeReport（いろいろな書き方）", () => {
  const A = "護岸の工事請負契約";
  const read = (...lines: string[]) => readChangeReport(lines.join("\n"));
  const change = (over: object = {}) => ({
    key: contractKey(A),
    before: 1_000_000_000,
    yen: 1_100_000_000,
    until: null,
    ...over,
  });

  it("議決のときの額の列があっても、変更の前と後を読む", () => {
    expect(
      read(
        "| 契約名 | 議決時の額 | 変更前 | 変更後 |",
        "|---|---|---|---|",
        `| ${A} | 10億円 | 10億円 | 11億円 |`
      )
    ).toEqual([change()]);
  });

  it("理由の中の日付や専決の日は、期限にしない", () => {
    expect(
      read(
        "| 契約名 | 変更前 | 変更後 | 変更理由 | 専決日 |",
        "|---|---|---|---|---|",
        `| ${A} | 10億円 | 11億円 | 令和7年4月1日の単価の改定 | 令和7年5月1日 |`
      )
    ).toEqual([change()]);
  });

  it("1 件だけの縦の表", () => {
    expect(
      read(
        "| 項目 | 内容 |",
        "|---|---|",
        "| 専決日 | 令和7年5月1日 |",
        `| 契約名 | ${A} |`,
        "| 契約金額 | 10億円 → 11億円（1億円増） |",
        "| 完成期限 | 令和8年3月31日 → 令和8年6月30日 |"
      )
    ).toEqual([change({ until: "2026-06-30" })]);
  });

  it("契約を横に並べた表", () => {
    expect(
      read(
        `| 項目 | ${A} | 橋の工事請負契約 |`,
        "|---|---|---|",
        "| 変更前の契約金額 | 10億円（令和元年9月20日議決） | 20億円 |",
        "| 変更後の契約金額 | 11億円 | 21億円 |",
        "| 完成期限 | 令和8年3月31日（変更なし） | 令和9年3月31日（変更なし） |"
      )
    ).toEqual([
      change({ until: "2026-03-31" }),
      {
        key: contractKey("橋の工事請負契約"),
        before: 2_000_000_000,
        yen: 2_100_000_000,
        until: "2027-03-31",
      },
    ]);
  });

  it("移り変わりの表は、最後の 2 行。同じ変更を別の表で読んでいれば使わない", () => {
    const history = [
      "| 時点 | 契約金額 | 完成期限 |",
      "|---|---|---|",
      "| 令和2年7月7日の議決 | 9億円 | 令和3年9月15日 |",
      "| 今回の変更前 | 10億円 | 令和3年9月15日 |",
      "| 今回の変更後 | 11億円 | 令和4年1月20日 |",
    ];
    expect(read(...history)).toEqual([
      change({ key: null, until: "2022-01-20" }),
    ]);
    expect(
      read(
        "| 契約名 | 変更前 | 変更後 |",
        "|---|---|---|",
        `| ${A} | 10億円 | 11億円 |`,
        "",
        ...history
      )
    ).toEqual([change()]);
  });

  it("「同上」の行は、額があれば次の変更、期限だけなら上の行の続き", () => {
    expect(
      read(
        "| 契約名 | 項目 | 変更前 | 変更後 |",
        "|---|---|---|---|",
        `| ${A} | 契約金額 | 10億円 | 11億円 |`,
        "| 同上 | 完成期限 | 令和8年3月31日 | 令和8年6月30日 |",
        "| 同上 | 契約金額 | 11億円 | 12億円 |"
      )
    ).toEqual([
      change({ until: "2026-06-30" }),
      change({ before: 1_100_000_000, yen: 1_200_000_000 }),
    ]);
  });

  it("額が書かれていない、期限だけの変更", () => {
    expect(
      read(
        "| 契約名 | 変更前 | 変更後 |",
        "|---|---|---|",
        `| ${A} | 令和8年3月31日 | 令和8年6月30日 |`
      )
    ).toEqual([change({ before: null, yen: null, until: "2026-06-30" })]);
  });

  it("額より前にあっても、「完成期限」と書かれた日付は期限", () => {
    expect(
      readChangeReport(
        "| 専決年月日 | 契約名 | 相手方 | 変更前 | 変更後 | 変更理由 |\n|---|---|---|---|---|---|\n| 令和8年2月27日 | 護岸の工事請負契約 | 乙社 | 完成期限 令和8年3月31日（7.11.12専決） | 完成期限 令和8年4月30日（金額は908,979,500円のまま） | 矢板の調達 |"
      )[0]
    ).toMatchObject({ yen: 908_979_500, until: "2026-04-30" });
  });
});

describe("contracts.json", () => {
  it("今ある契約の中身が、要約と同じ（違ったら build-contracts で作り直す）", async () => {
    const saved: Contract[] = JSON.parse(await readFile(contractsPath, "utf8"));
    const { contracts, notes } = await buildContractsFromRepo();
    expect(saved.length).toBeGreaterThanOrEqual(110);
    // 会期の PR と要約の PR が続けて入ると、次の取り込みまで古いままになる。
    // 新しい契約・新しい変更が足りないだけでは止めない
    for (const old of saved) {
      const now = contracts.find((c) => c.billId === old.billId);
      expect(now).toEqual({ ...old, changes: now?.changes });
      expect(now?.changes.slice(0, old.changes.length)).toEqual(old.changes);
    }
    // 令和8年までの議案と報告は、市の PDF とも合わせて、全部つながると確かめた。
    // 新しい回の分は、要約の PR の本文に出るので、そこで見る
    expect(notes.filter((note) => /^r0[1-8]-/.test(note))).toEqual([]);
  });

  it("額も期限も、契約として考えられる範囲にある", async () => {
    const { contracts } = await buildContractsFromRepo();
    for (const { name, yen, until, changes } of contracts) {
      for (const v of [{ yen, until }, ...changes]) {
        expect(v.yen, name).toBeGreaterThan(3e8);
        // 変えても、もとの半分〜2 倍に収まる（別の契約の額を拾っていない）
        expect(v.yen / yen, name).toBeGreaterThan(0.5);
        expect(v.yen / yen, name).toBeLessThan(2);
        if (v.until) expect(v.until, name).toMatch(/^20[2-5]\d-\d\d-\d\d$/);
        // 期限が 2 年より縮むことは、まず無い（契約を結んだ日などを拾っていない）
        if (v.until && until) {
          const years = Number(v.until.slice(0, 4)) - Number(until.slice(0, 4));
          expect(years, name).toBeGreaterThanOrEqual(-1);
        }
      }
    }
  });
});
