const NUMBER =
  /^(?:(令和|平成)(元|\d+)年(度?))?(決算市|決算水|決算交|決算病|決算|市報|諮問市|諮問|請願|陳情|市|水|交|病|議)?第?(\d+)号(?:議案)?$/;

/** 種類の字を途中まで打ったもの（「諮問第3号」は「諮問市第3号」） */
const PARTIAL_KINDS = new Set(["決算", "諮問"]);

const compact = (text: string) =>
  text
    .normalize("NFKC")
    .replace(/\s+/g, "")
    .replace(/第(\d+)議案$/, "第$1号議案");

const westernYear = (era: string, n: string) =>
  (era === "令和" ? 2018 : 1988) + (n === "元" ? 1 : Number(n));

/** 番号と、出された定例会の始まりの日（YYYY-MM-DD）から見分ける */
type BillNumberMatcher = (
  billNumber: string | null,
  sessionStart?: string | null
) => boolean;

/**
 * 打たれた言葉が議案の番号（「請願第12号」「市第5号議案」「第12号」）なら、番号の合う議案を見分ける関数。
 * 番号でなければ null。種類の字が無い「第12号」「議案第12号」は、どの種類の 12 号にも当てる。
 * 「令和6年度」「令和6年」が付いていれば、その年度・その年の定例会のものに絞る
 */
export function billNumberMatcher(query: string): BillNumberMatcher | null {
  // 「議案第5号」の「議」は、議員が出す「議第5号議案」の字ではない
  const asked = compact(query)
    .replace(/議案(第?\d+号)$/, "$1")
    .match(NUMBER);
  if (!asked) return null;
  const [, era, n, fiscal, kind, number] = asked;
  const year = era ? westernYear(era, n) : null;
  return (billNumber, sessionStart) => {
    const found = compact(billNumber ?? "").match(NUMBER);
    if (!found || Number(found[5]) !== Number(number)) return false;
    const own = found[4];
    // 市の一覧で種類の字が落ちている番号は、どの種類で探しても当てる
    const sameKind =
      !kind ||
      !own ||
      own === kind ||
      (PARTIAL_KINDS.has(kind) && own.startsWith(kind));
    if (!sameKind) return false;
    if (year === null) return true;
    // 番号に年度が書いてあれば、そちらを見る（前の年度の請願が、次の年度の定例会に出ている）
    if (fiscal && found[1]) return westernYear(found[1], found[2]) === year;
    if (!sessionStart) return false;
    const [y, m] = sessionStart.split("-").map(Number);
    return (fiscal && m < 4 ? y - 1 : y) === year;
  };
}

/** 番号で探したときに出す説明 */
export const BILL_NUMBER_NOTE =
  "番号の合う議案です。番号は年度ごとに付け直されるので、同じ番号の議案がいくつかあることがあります。";
