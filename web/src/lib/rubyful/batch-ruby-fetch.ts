/**
 * Rubyful V2 の問い合わせを、いくつかずつまとめて送る。
 *
 * Rubyful は文の入れ物 1 つにつき 1 回問い合わせ、全部の返事がそろってから
 * 一度に付ける。問い合わせ先は HTTP/1.1 なので、ブラウザは同時に 6 件しか
 * 送れない。トップでは 85 件が順番待ちになり、付くまで 10 秒かかっていた。
 * 同じときに出た問い合わせの文を区切りの印でつないで送り、返事を分けて返す
 * （2026-12-22 にトップの 85 件で比べ、1 件ずつ送ったときと同じ結果だった）。
 */

const RUBY_API_PATH = "/api/v1/ruby";
/** 文と文の間に置く印。返事をこれで分ける */
const CUT = '<hr data-ruby-cut="">';
/** 1 回に送る文の長さの目安（長いほど返事が遅い。15,000 字で約 1 秒） */
const MAX_BATCH_LENGTH = 15000;
/** 問い合わせがそろうのを待つ時間（Rubyful のやり直しは少しずつずれて来る） */
const COLLECT_MS = 10;

type Fetch = typeof fetch;

/** 文のほか、付け方の指定（どの問い合わせも同じ）が入っている */
interface RubyRequest {
  text: string;
}

interface Waiting {
  input: Parameters<Fetch>[0];
  init: RequestInit;
  request: RubyRequest;
  resolve: (response: Response | Promise<Response>) => void;
}

/** ふりがなの問い合わせなら中身を、ほかの通信なら null を返す */
export function readRubyRequest(
  input: Parameters<Fetch>[0],
  init: RequestInit | undefined
): RubyRequest | null {
  if (init?.method !== "POST" || typeof init.body !== "string") return null;
  const url = input instanceof Request ? input.url : String(input);
  if (!url.endsWith(RUBY_API_PATH)) return null;
  try {
    const body = JSON.parse(init.body);
    return typeof body?.text === "string" ? body : null;
  } catch {
    return null;
  }
}

/** 順番を変えずに、長さの目安までずつの組に分ける（長い文は 1 つで 1 組） */
export function groupByLength<T>(
  items: readonly T[],
  lengthOf: (item: T) => number,
  max: number
): T[][] {
  const groups: T[][] = [];
  let length = 0;
  for (const item of items) {
    const next = lengthOf(item);
    const last = groups.at(-1);
    if (last && length + next <= max) {
      last.push(item);
      length += next;
    } else {
      groups.push([item]);
      length = next;
    }
  }
  return groups;
}

function rubyResponse(text: string): Response {
  return new Response(JSON.stringify({ status: "success", data: { text } }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

/**
 * ふりがなの問い合わせだけをまとめる fetch を作る。ほかの通信はそのまま通す。
 *
 * @param isDone その文にもうふりがなを付け終えているか（true なら問い合わせない）
 */
export function createBatchRubyFetch(
  baseFetch: Fetch,
  isDone: (html: string) => boolean = () => false
): Fetch {
  let waiting: Waiting[] = [];

  const sendOne = ({ input, init, resolve }: Waiting) =>
    resolve(baseFetch(input, init));

  const failAll = (group: Waiting[], reason: unknown) => {
    for (const w of group) w.resolve(Promise.reject(reason));
  };

  const sendGroup = async (group: Waiting[]) => {
    if (group.length === 1) return sendOne(group[0]);
    const [{ input, init, request }] = group;
    let response: Response;
    try {
      response = await baseFetch(input, {
        ...init,
        body: JSON.stringify({
          ...request,
          text: group.map((w) => w.request.text).join(CUT),
        }),
      });
    } catch (error) {
      // つながらない。1 件ずつ送って混雑を増やさず、Rubyful のやり直しに任せる
      return failAll(group, error);
    }
    if (response.status === 429 || response.status === 503) {
      return failAll(group, new Error(`HTTP ${response.status}`));
    }
    try {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const texts = String((await response.json())?.data?.text).split(CUT);
      if (texts.length !== group.length) throw new Error("数が合わない");
      group.forEach((w, i) => {
        w.resolve(rubyResponse(texts[i]));
      });
    } catch {
      // まとめた文を受け付けてもらえなかったら、 1 件ずつ送る
      group.forEach(sendOne);
    }
  };

  const flush = () => {
    const items = waiting;
    waiting = [];
    const groups = groupByLength(
      items,
      (w) => w.request.text.length,
      MAX_BATCH_LENGTH
    );
    for (const group of groups) void sendGroup(group);
  };

  return (input, init) => {
    const request = readRubyRequest(input, init);
    if (!request || !init) return baseFetch(input, init);
    if (isDone(request.text)) {
      return Promise.resolve(rubyResponse(request.text));
    }
    return new Promise((resolve) => {
      if (waiting.length === 0) window.setTimeout(flush, COLLECT_MS);
      waiting.push({ input, init, request, resolve });
    });
  };
}
