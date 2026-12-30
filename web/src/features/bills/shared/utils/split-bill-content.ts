/** 本文から取り分けて、ページの別の所に出すもの */
export type SplitBillContent = {
  body: string;
  /** 「議案のPDF（全4ページ）をもとに…」のような、もとの資料についての断り書き */
  sourceNotes: string[];
  /** 審査を任された委員会の名前 */
  committee: string | null;
};

const SOURCE_NOTE =
  /^(?:※ ?議案|議案の ?(?:PDF|ＰＤＦ)|（議案の ?PDF|「約」の付いた)/;
const COMMITTEE_SECTION =
  /(?:^|\n)## [^\n]*審査を任された委員会[^\n]*\n+([^\n]+?委員会)です。[ \t]*(?=\n+## |\s*$)/;

/**
 * 本文の終わりの断り書きと、1 行だけの「審査を任された委員会」の欄を取り分ける。
 * 断り書きは「ことばの説明」の続きに見えてしまい、委員会は 1 行のために囲みが 1 つ増えるため。
 */
export function splitBillContent(markdown: string): SplitBillContent {
  const committee = markdown.match(COMMITTEE_SECTION);
  const paragraphs = (
    committee ? markdown.replace(COMMITTEE_SECTION, "") : markdown
  )
    .trimEnd()
    .split(/\n{2,}/);
  const sourceNotes: string[] = [];
  while (
    paragraphs.length > 1 &&
    SOURCE_NOTE.test(paragraphs[paragraphs.length - 1])
  ) {
    sourceNotes.unshift(paragraphs.pop() as string);
  }
  return {
    body: `${paragraphs.join("\n\n")}\n`,
    sourceNotes: sourceNotes.map((note) => note.replace(/^※ ?/, "")),
    committee: committee?.[1] ?? null,
  };
}

const PUBLISHED_DAY =
  /^(?:条例[がはを]、?)?公布(?:された|した)?の?日(?:（[^（）]*）)?から/;
const RULE_DAY =
  /^(?:市が|市の)?規則で(?:決める|定める)日(?:（[^（）]*）)?から/;

/**
 * 「いつから」の欄に日付が無いとき、初めの一文から始まり方を短く出す。
 * 日によって始まる所が分かれる議案（箇条書き・「ただし」・「多くの部分は」）は、短くすると違ってしまうので出さない
 */
export function startPhrase(markdown: string): string | null {
  const section = markdown.match(
    /(?:^|\n)## いつから[^\n]*\n+([\s\S]+?)(?=\n## |$)/
  )?.[1];
  if (!section || /ただし|\n[-*] |^[-*] /.test(section)) return null;
  // 続きの文に、別の始まり（「一部は10月1日から」など）が書いてあるもの
  const rest = section.slice(section.indexOf("。") + 1);
  if (section.includes("。") && /から|\d月|\d日/.test(rest)) return null;
  if (PUBLISHED_DAY.test(section)) return "公布された日から";
  if (RULE_DAY.test(section)) {
    return "市が規則で決める日から（日付は議案に書かれていません）";
  }
  return null;
}

/** 請願の要約の終わりの「結果は不採択でした。」を、すぐ上の札に同じ結果があるときだけ外す */
export function dropResultSentence(
  summary: string,
  resultLabel: string | null
): string {
  if (!resultLabel) return summary;
  const end = `結果は${resultLabel}でした。`;
  for (const tail of [`市会での${end}`, end]) {
    const rest = summary.slice(0, -tail.length);
    if (summary.endsWith(tail) && rest.endsWith("。")) return rest;
  }
  return summary;
}
