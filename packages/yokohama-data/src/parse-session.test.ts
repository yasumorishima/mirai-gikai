import { describe, expect, it } from "vitest";
import {
  mapResultToStatus,
  parseSessionIndex,
  parseSessionName,
  parseSessionPage,
  parseSubmissionLabel,
  parseTableCaption,
  toHalfWidthDigits,
} from "./parse-session";

// 市のページと同じ見出しの並びを、架空の文で組んだもの（市の文章はリポジトリに入れない）
const PAGE = `<!doctype html><html><head><title>議案一覧（令和８年第３回定例会）　横浜市</title></head><body>
<h1>議案一覧（令和８年第３回定例会）</h1>
<div class="h2bg"><div><h2><span>目次</span></h2></div></div>
<div class="wysiwyg_wp"><ul><li><a href="#gi01">分類A</a></li></ul></div>
<div class="h2bg"><div><h2><span>市長職務代理者提出議案</span></h2></div></div>
<div class="wysiwyg_wp"><div style="border:1px solid #ccc"><strong>9月9日提出（一般議案）</strong></div>
<div class="h3bg"><div><h3><span><a id="gi01">分類A</a></span></h3></div></div>
<div class="h4bg"><div><h4>議案名：架空の議案その一</h4></div></div>
<div class="h5bg"><div><h5><span>議案番号：市報第7号</span></h5></div></div>
<h6>内容：</h6><p>一行目<br>二行目</p><h6>結果：了承</h6>
<div class="h4bg"><div><h4>議案名：架空の議案その二</h4></div></div>
<div class="h5bg"><div><h5><span>議案番号：<a href="gianR08-3.files/x.pdf" class="resourceLink">市第42号議案（PDF：229KB）</a></span></h5></div></div>
<h6>内容：</h6><p>説明</p><h6>結果：<a href="gianR08-3.files/y.pdf">附帯意見を付し可決（PDF：87KB）</a></h6>
<div class="h4bg"><div><h4>件名：架空の継続請願</h4></div></div>
<div class="h5bg"><div><h5><span>請願番号：令和6年度請願第24号</span></h5></div></div>
<h6>内容：</h6><p><strong>9月1日提出</strong>の文</p><h6>結果：不採択</h6>
<div class="h5bg"><div><h5><span><strong>9月25日提出（予算議案）</strong></span></h5></div></div>
<div class="h3bg"><div><h3><span>分類B</span></h3></div></div>
<div class="h4bg"><div><h4>議案名：架空の補正予算</h4></div></div>
<div class="h5bg"><div><h5><span>議案番号：市第50号議案</span></h5></div></div>
<h6>内容：</h6><p>予算の説明</p><h6>結果：可決</h6>
<h6>修正の動議</h6><p><a href="gianR08-3.files/m1.pdf">市第50号議案に対する修正の動議（PDF：87KB）</a><br>（提出者：架空一郎君ほか７名）</p><h6>結果：否決</h6>
<h6>修正の動議</h6><p><a href="gianR08-3.files/m2.pdf">市第50号議案に対する修正の動議（PDF：97KB）</a><br>（提出者：架空二郎君ほか10名）</p><h6>結果：否決</h6>
<div class="h4bg"><div><h4> </h4></div></div>
<div class="h4bg"><div><h4>議案名：架空の未決議案</h4></div></div>
<div class="h5bg"><div><h5><span>議案番号：市第 ５１ 号議案※内容の一部訂正</span></h5></div></div>
<h6>内容：</h6><p>説明</p><h6>結果：</h6>
</div>
<div class="h2bg"><div><h2><span>請願</span></h2></div></div>
<div class="wysiwyg_wp"><div style="border:1px solid #ccc"><strong>9月9日提出（請願）</strong></div>
<div class="h3bg"><div><h3><span><a id="seigan01"><strong>請願</strong></a></span></h3></div></div>
<div class="h4bg"><div><h4>件名：架空の請願</h4></div></div>
<div class="h5bg"><div><h5><span>請願番号：請願第7号</span></h5></div></div>
<h6>内容：</h6><p style="text-align: left">請願の文</p> <h6>結果：不採択</h6>
</div>
<div class="h2bg"><div><h2><span>関連情報・リンク</span></h2></div></div>
<div class="h4bg"><div><h4>議案名：ここは読まない</h4></div></div>
</body></html>`;

const URL_ =
  "https://www.city.yokohama.lg.jp/shikai/kiroku/kekka/gianR08-3.html";

describe("parseSessionName", () => {
  it("定例会・臨時会・全角数字・元年を読む", () => {
    expect(parseSessionName("議案一覧（令和８年第３回定例会）")).toEqual({
      name: "令和8年第3回定例会",
      slug: "r08-3",
      year: 2026,
    });
    expect(parseSessionName("令和5年第1回臨時会")?.slug).toBe("r05-r1");
    expect(parseSessionName("令和元年第2回定例会")).toEqual({
      name: "令和元年第2回定例会",
      slug: "r01-2",
      year: 2019,
    });
    expect(parseSessionName("平成31年第1回定例会")).toBeNull();
  });
});

describe("parseSubmissionLabel", () => {
  it("日付と区分を読む", () => {
    expect(
      parseSubmissionLabel("2月10日提出（現年度分・一般議案）", 2026)
    ).toEqual({
      submittedOn: "2026-02-10",
      billType: "現年度分・一般議案",
    });
    expect(parseSubmissionLabel("３月２４日提出", 2026)).toEqual({
      submittedOn: "2026-03-24",
      billType: null,
    });
  });
  it("全角数字を半角にする", () => {
    expect(toHalfWidthDigits("第１２回")).toBe("第12回");
  });
});

describe("parseSessionPage", () => {
  const { session, content } = parseSessionPage(PAGE, URL_);

  it("会期を読む", () => {
    expect(session.slug).toBe("r08-3");
    expect(session.name).toBe("令和8年第3回定例会");
    expect(session.year).toBe(2026);
  });

  it("目次と関連情報の節は読まず、議案と請願だけを順に読む", () => {
    expect(session.bills.map((b) => b.key)).toEqual([
      "r08-3:市報第7号",
      "r08-3:市第42号議案",
      "r08-3:令和6年度請願第24号",
      "r08-3:市第50号議案",
      "r08-3:市第51号議案",
      "r08-3:請願第7号",
    ]);
  });

  it("修正の動議の結果で議案の結果を上書きしない", () => {
    const b = session.bills[3];
    expect(b.result).toBe("可決");
    expect(b.amendments).toEqual([
      {
        pdfUrl:
          "https://www.city.yokohama.lg.jp/shikai/kiroku/kekka/gianR08-3.files/m1.pdf",
        proposers: "架空一郎君ほか７名",
        result: "否決",
      },
      {
        pdfUrl:
          "https://www.city.yokohama.lg.jp/shikai/kiroku/kekka/gianR08-3.files/m2.pdf",
        proposers: "架空二郎君ほか10名",
        result: "否決",
      },
    ]);
    expect(session.bills[0].amendments).toEqual([]);
  });

  it("知らない見出しと、動議でない 2 つ目の結果は止める", () => {
    const unknown = PAGE.replace(
      "<h6>内容：</h6><p>説明</p>",
      "<h6>備考</h6><p>説明</p>"
    );
    expect(() => parseSessionPage(unknown, URL_)).toThrow("知らない見出し");
    const twice = PAGE.replace(
      "<h6>結果：了承</h6>",
      "<h6>結果：了承</h6><h6>結果：可決</h6>"
    );
    expect(() => parseSessionPage(twice, URL_)).toThrow("結果が 2 つ");
  });

  it("事実の欄を読む", () => {
    const [b1, b2, pet, , b4, p] = session.bills;
    // 議案の見出しの下にあっても、請願の番号なら請願として読む（本文の strong で区切らない）
    // 前の年度の番号のままの請願は、継続と分かるようにし、このページの日付を提出日にしない
    expect(pet).toMatchObject({
      kind: "petition",
      submitter: "前の会期からの継続",
      billType: null,
      category: "請願",
      result: "不採択",
      submittedOn: null,
    });
    expect(p.submitter).toBe("請願");
    expect(b1).toMatchObject({
      name: "架空の議案その一",
      kind: "bill",
      submitter: "市長職務代理者提出議案",
      submittedOn: "2026-09-09",
      billType: "一般議案",
      category: "分類A",
      pdfUrl: null,
      result: "了承",
      resultDocUrl: null,
    });
    expect(b2.pdfUrl).toBe(
      "https://www.city.yokohama.lg.jp/shikai/kiroku/kekka/gianR08-3.files/x.pdf"
    );
    expect(b2.result).toBe("附帯意見を付し可決");
    expect(b2.resultDocUrl).toBe(
      "https://www.city.yokohama.lg.jp/shikai/kiroku/kekka/gianR08-3.files/y.pdf"
    );
    expect(b4).toMatchObject({
      submittedOn: "2026-09-25",
      billType: "予算議案",
      category: "分類B",
      result: null,
    });
    expect(p).toMatchObject({
      name: "架空の請願",
      kind: "petition",
      submitter: "請願",
      billType: null,
      result: "不採択",
    });
  });

  it("「内容：」の文は事実のデータに入れず、別のキャッシュにだけ入れる", () => {
    expect(JSON.stringify(session)).not.toContain("一行目");
    expect(content["r08-3:市報第7号"]).toBe("一行目\n二行目");
    expect(content["r08-3:請願第7号"]).toBe("請願の文");
  });

  it("議案番号の重複は止める", () => {
    const dup = PAGE.replace("市第42号議案（PDF", "市報第7号（PDF");
    expect(() => parseSessionPage(dup, URL_)).toThrow("重複");
  });

  it("会期名が読めないページは止める", () => {
    expect(() =>
      parseSessionPage("<html><body><h1>別のページ</h1></body></html>", URL_)
    ).toThrow("会期名");
  });
});

// 令和 6 年第 2 回定例会より前の、表で書かれたページ（架空の文）
const TABLE_PAGE = `<html><body><h1>議案一覧（令和５年第１回定例会）</h1>
<table><caption>［目次］</caption><tr><th>［目次］</th></tr><tr><td><a href="#a">分類</a></td><td>3月16日提出</td></tr></table>
<div class="h2bg"><div><h2><span>市長提出議案（２月７日提出）</span></h2></div></div>
<h3>現年度分議案</h3>
<table><caption>現年度分議案</caption>
<tr><th>&nbsp;</th><th>議案番号</th><th>議案名</th><th>内容</th><th>結果</th></tr>
<tr><td rowspan="2"><a id="a">分類甲</a></td><td><a href="gianR05-1.files/a.pdf">市第１号議案</a></td><td>架空の条例</td><td>一行目<br>二行目<ul><li>項目</li></ul></td><td>可決</td></tr>
<tr><td><p>市第 2 号議案</p></td><td>架空の条例二</td><td>説明</td><td>追認</td></tr>
<tr><td>分類乙</td><td rowspan="3">市第3号議案</td><td rowspan="3">架空の契約</td><td rowspan="3">説明</td><td rowspan="3">取り下げ</td></tr><tr></tr><tr></tr>
</table>
<table><caption>新年度分議案（予算関係議案）</caption>
<tr><th>&nbsp;</th><th>議案番号</th><th>議案名</th><th>内容（カッコ内は前年度との比較）</th><th>結果</th></tr>
<tr><td>予算</td><td>市第4号議案</td><td>架空の予算</td><td>説明</td><td>可決</td></tr>
</table>
<table><caption>請願（2月17日委員会付託）</caption>
<tr><th>&nbsp;</th><th>請願番号</th><th>件名</th><th>要旨</th><th>結果</th></tr>
<tr><td>請願</td><td>請願第1号</td><td>架空の請願</td><td>請願の文</td><td>不採択</td></tr>
</table>
<table><caption>議員提出議案(3月16日)</caption>
<tr><th>決議</th><th>議案番号</th><th>議案名</th><th>&nbsp;</th><th>結果</th></tr>
<tr><td>決議</td><td>議第1号議案</td><td>架空の決議</td><td>&nbsp;</td><td>可決</td></tr>
</table>
<h2>関連情報・リンク</h2></body></html>`;

describe("parseSessionPage（表の形）", () => {
  const url =
    "https://www.city.yokohama.lg.jp/shikai/kiroku/kekka/gianR05-1.html";
  const { session, content } = parseSessionPage(TABLE_PAGE, url);

  it("目次の表は読まず、議案の表を行ごとに読む", () => {
    expect(session.slug).toBe("r05-1");
    expect(session.bills.map((b) => b.key)).toEqual([
      "r05-1:市第1号議案",
      "r05-1:市第2号議案",
      "r05-1:市第3号議案",
      "r05-1:市第4号議案",
      "r05-1:請願第1号",
      "r05-1:議第1号議案",
    ]);
  });

  it("rowspan の分類・見出しの提出者と日付・区分を引き継ぐ", () => {
    const [b1, b2, b3, b4, p, g] = session.bills;
    expect(b1).toMatchObject({
      submitter: "市長提出議案",
      submittedOn: "2023-02-07",
      billType: "現年度分議案",
      category: "分類甲",
      pdfUrl:
        "https://www.city.yokohama.lg.jp/shikai/kiroku/kekka/gianR05-1.files/a.pdf",
      result: "可決",
    });
    expect(b2).toMatchObject({
      category: "分類甲",
      result: "追認",
      pdfUrl: null,
    });
    expect(b3).toMatchObject({ category: "分類乙", result: "取り下げ" });
    expect(b4).toMatchObject({
      submitter: "市長提出議案",
      submittedOn: "2023-02-07",
      billType: "新年度分議案（予算関係議案）",
    });
    expect(p).toMatchObject({
      kind: "petition",
      submitter: "請願",
      submittedOn: null,
      billType: null,
      name: "架空の請願",
    });
    expect(g).toMatchObject({
      submitter: "議員提出議案",
      submittedOn: "2023-03-16",
      category: "決議",
    });
  });

  it("内容の列はキャッシュにだけ入れる", () => {
    expect(content["r05-1:市第1号議案"]).toBe("一行目\n二行目\n項目");
    expect(content["r05-1:請願第1号"]).toBe("請願の文");
    expect(content["r05-1:議第1号議案"]).toBeUndefined();
    expect(JSON.stringify(session)).not.toContain("一行目");
  });

  it("読めない表の見出しは止める", () => {
    const bad = TABLE_PAGE.replace(
      "<caption>現年度分議案</caption>",
      "<caption>なにか</caption>"
    );
    expect(() => parseSessionPage(bad, url)).toThrow("表の見出し");
  });
});

describe("parseTableCaption", () => {
  const prev = {
    submitter: "市長提出議案",
    submittedOn: "2020-02-13",
    billType: null,
  };
  it.each([
    [
      "市長提出議案（2月13日提出）　現年度分議案",
      null,
      {
        submitter: "市長提出議案",
        submittedOn: "2020-02-13",
        billType: "現年度分議案",
      },
    ],
    [
      "決算議案（9月9日提出）",
      null,
      {
        submitter: "市長提出議案",
        submittedOn: "2020-09-09",
        billType: "決算議案",
      },
    ],
    ["新年度分議案　", prev, { ...prev, billType: "新年度分議案" }],
    [
      "第3回定例会継続",
      null,
      { submitter: "前の会期からの継続", submittedOn: null, billType: null },
    ],
  ] as const)("%s", (caption, p, expected) => {
    expect(parseTableCaption(caption, 2020, p)).toEqual(expected);
  });
  it("前の表が無いのに提出者の無い見出しは null", () => {
    expect(parseTableCaption("新年度分議案", 2020, null)).toBeNull();
  });
});

describe("parseSessionIndex", () => {
  it("議案一覧のリンクを新しい順のまま重複なく読む", () => {
    const html = `<a href="/shikai/kiroku/kekka/gian.html">議案及び審議結果</a>
      <a href="/shikai/kiroku/kekka/gianR08-4.html">議案一覧（令和8年第4回定例会）</a>
      <a href="/shikai/kiroku/kekka/gianR08-4.html">議案一覧（令和8年第4回定例会）</a>
      <a href="/shikai/kiroku/kekka/gianR05-r1.html">議案一覧（令和5年第1回臨時会）</a>
      <a href="/shikai/kiroku/kekka/gian3101.html">議案一覧（平成３１年第１回定例会）</a>`;
    const list = parseSessionIndex(
      html,
      "https://www.city.yokohama.lg.jp/shikai/kiroku/kekka/"
    );
    expect(list.map((s) => s.name.slug)).toEqual(["r08-4", "r05-r1"]);
    expect(list[0].url).toBe(
      "https://www.city.yokohama.lg.jp/shikai/kiroku/kekka/gianR08-4.html"
    );
  });
});

describe("mapResultToStatus", () => {
  it.each([
    [null, "submitted"],
    ["可決", "approved"],
    ["附帯意見を付し可決", "approved"],
    ["認定", "approved"],
    ["了承", "reported"],
    ["同意", "approved"],
    ["承認", "approved"],
    ["異議のない旨答申", "approved"],
    ["否決", "rejected"],
    ["撤回", "rejected"],
    ["不採択", "rejected"],
    ["採択", "adopted"],
    ["一部採択", "partially_adopted"],
    ["趣旨採択", "partially_adopted"],
    ["継続審査", "in_committee"],
    ["追認", "approved"],
    ["取り下げ", "rejected"],
    ["不認定", "rejected"],
    ["不承認", "rejected"],
    ["不同意", "rejected"],
  ] as const)("%s → %s", (input, expected) => {
    expect(mapResultToStatus(input)).toBe(expected);
  });
  it("知らない表記は止める", () => {
    expect(() => mapResultToStatus("保留")).toThrow();
  });
});
