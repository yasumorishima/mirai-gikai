/** 1 つの語について、打たれた語のほかに探す書き方の上限（問い合わせを増やしすぎない） */
export const SEARCH_VARIANTS_MAX = 3;

/** どれで打っても、ほかの書き方も探す（同じもの・同じ意味の書き方だけ） */
const SAME_WORDS: readonly (readonly string[])[] = [
  ["子ども", "こども", "子供"],
  ["保育園", "保育所"],
  ["駐輪場", "自転車駐車場"],
  ["敬老パス", "敬老特別乗車証"],
  ["空き家", "空家"],
  ["マイナンバー", "個人番号"],
  ["埠頭", "ふ頭"],
  ["橋梁", "橋りょう"],
  ["盛り土", "盛土"],
  ["トイレ", "便所"],
  ["ワクチン", "予防接種"],
  ["GREEN×EXPO", "園芸博"],
  ["車いす", "車椅子"],
  ["建て替え", "建替え"],
  ["一人暮らし", "ひとり暮らし"],
];

/**
 * ふだんの言い方 → 議案や要約での書き方。
 *
 * 右の語のほうが広いことがあるので（「地下鉄」と「高速鉄道」など）、逆向きには使わない。
 * 足すときは、足した語だけで見つかる議案が、打った人の探すものかを実データで見る
 * （「リサイクル」→「資源化」は、条例名に当たるだけで関係のない議案ばかりだった）。
 */
const EVERYDAY_WORDS: Readonly<Record<string, readonly string[]>> = {
  ゴミ: ["ごみ"],
  タバコ: ["たばこ"],
  障がい: ["障害"],
  障碍: ["障害"],
  水道代: ["水道料金"],
  下水道代: ["下水道使用料"],
  国保: ["国民健康保険"],
  特養: ["特別養護老人ホーム"],
  花博: ["園芸博", "GREEN×EXPO"],
  万博: ["園芸博", "GREEN×EXPO"],
  // 同じ意味ではないが、同じ話の議案（カジノは IR の施設の一部）
  カジノ: ["統合型リゾート"],
  統合型リゾート: ["カジノ"],
  IR: ["統合型リゾート", "カジノ"],
  ズーラシア: ["よこはま動物園"],
  引きこもり: ["ひきこもり"],
  スマホ: ["スマートフォン"],
  癌: ["がん"],
  崖: ["がけ"],
  土砂崩れ: ["土砂災害", "がけ"],
  がけ崩れ: ["がけ"],
  崖崩れ: ["がけ"],
  子ども医療費: ["小児医療費"],
  こども医療費: ["小児医療費"],
  子供医療費: ["小児医療費"],
  ワクチン接種: ["予防接種"],
  児相: ["児童相談所"],
  育休: ["育児休業"],
  養護学校: ["特別支援学校"],
  立ち退き: ["明渡し", "明け渡し"],
  焼却場: ["焼却工場"],
  新庁舎: ["市庁舎"],
  議員の給料: ["議員報酬"],
  エアコン: ["空調"],
  学童: ["放課後児童"],
  学童保育: ["放課後児童"],
  地下鉄: ["高速鉄道"],
  市営地下鉄: ["高速鉄道"],
  // 条例や予算では「乗合自動車」と書く
  市バス: ["市営バス", "乗合自動車"],
  市営バス: ["乗合自動車"],
  バス代: ["バスの運賃", "乗合自動車"],
  お年寄り: ["高齢者"],
  シニア: ["高齢者"],
  借金: ["市債"],
  学費: ["授業料"],
  先生: ["教員"],
  教師: ["教員"],
  火葬場: ["斎場"],
  火事: ["火災"],
  残業: ["時間外"],
  ボーナス: ["期末手当"],
  退職金: ["退職手当"],
  住民税: ["市民税"],
  母子家庭: ["ひとり親"],
  シングルマザー: ["ひとり親"],
  クルーズ船: ["客船"],
  公営住宅: ["市営住宅"],
  再エネ: ["再生可能エネルギー"],
  健診: ["健康診査"],
  病院代: ["医療費"],
  クーラー: ["空調"],
  お墓: ["墓地"],
  公民館: ["地区センター"],
  野球場: ["横浜スタジアム"],
  訴訟: ["訴え"],
  裁判: ["訴え"],
  LGBT: ["性的少数者"],
  はんこ: ["押印"],
  ペット: ["動物愛護"],
  犬: ["動物愛護"],
  猫: ["動物愛護"],
  路上喫煙: ["喫煙"],
  禁煙: ["喫煙"],
  喫煙所: ["喫煙"],
  男女平等: ["男女共同参画"],
  ホームレス: ["生活自立支援施設"],
  防犯カメラ: ["監視カメラ"],
  非正規職員: ["会計年度任用職員"],
  非正規: ["会計年度任用職員"],
  アルバイト: ["会計年度任用職員"],
  放課後キッズ: ["放課後児童"],
  キッズクラブ: ["放課後児童"],
  ベイスターズ: ["横浜スタジアム"],
  横浜ベイスターズ: ["横浜スタジアム"],
  DeNAベイスターズ: ["横浜スタジアム"],
  横浜DeNAベイスターズ: ["横浜スタジアム"],
};

/** 表の語が中に入っているだけの、別の言葉（「大学費用」の「学費」など） */
const OTHER_WORDS = [
  "大学費",
  "全国保",
  "都市バス",
  "トイレット",
  "裁判所",
  "裁判官",
  "盲導犬",
];

const VARIANTS = new Map<string, readonly string[]>([
  ...SAME_WORDS.flatMap((words) =>
    words.map(
      (word) => [word.toLowerCase(), words.filter((w) => w !== word)] as const
    )
  ),
  ...Object.entries(EVERYDAY_WORDS).map(
    ([word, others]) => [word.toLowerCase(), others] as const
  ),
]);

/** 長い語から当てる（「学童保育」を「学童」より、「下水道代」を「水道代」より先に） */
const WORDS = [...VARIANTS.keys()].sort((a, b) => b.length - a.length);

function indexOfWord(text: string, word: string): number {
  return /^[a-z]+$/.test(word)
    ? text.search(new RegExp(`(?<![a-z])${word}(?![a-z])`))
    : text.indexOf(word);
}

/** 対応表に出てくる言葉の全部（議案での書き方のほうも） */
const ALL_WORDS = [
  ...new Set([
    ...WORDS,
    ...[...VARIANTS.values()].flat().map((w) => w.toLowerCase()),
  ]),
].sort((a, b) => b.length - a.length);

/** 文の中にある、対応表の言葉の場所（「敬老パス廃止」の「敬老パス」）。無ければ null */
export function findKnownWord(
  text: string
): { at: number; length: number } | null {
  const lower = text.toLowerCase();
  if (OTHER_WORDS.some((w) => lower.includes(w))) return null;
  const word = ALL_WORDS.find((w) => indexOfWord(lower, w) >= 0);
  return word ? { at: indexOfWord(lower, word), length: word.length } : null;
}

/**
 * 打たれた語の、ほかの書き方（「粗大ゴミ」→「粗大ごみ」）。無ければ空。
 *
 * 英字だけの語（IR）は、前後が英字でないときだけ（「AIR」の中の IR を拾わない）。
 *
 * @param term splitSearchTerms で分けた 1 語
 */
export function searchVariants(term: string): string[] {
  const lower = term.toLowerCase();
  if (OTHER_WORDS.some((w) => lower.includes(w))) return [];
  const word = WORDS.find((w) => indexOfWord(lower, w) >= 0);
  if (!word) return [];
  const at = indexOfWord(lower, word);
  const variants = (VARIANTS.get(word) ?? []).map(
    (other) => term.slice(0, at) + other + term.slice(at + word.length)
  );
  // 打たれた語を含む書き方は、打たれた語だけで見つかる
  return variants
    .filter((v) => !v.toLowerCase().includes(lower))
    .slice(0, SEARCH_VARIANTS_MAX);
}
