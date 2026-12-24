/**
 * Rubyful V2 の問い合わせを、いくつかずつまとめて送る。
 *
 * Rubyful は文の入れ物 1 つにつき 1 回問い合わせ、全部の返事がそろってから
 * 一度に付ける。問い合わせ先は HTTP/1.1 なので、ブラウザは同時に 6 件しか
 * 送れない。トップでは 85 件が順番待ちになり、付くまで 10 秒かかっていた。
 * 同じときに出た問い合わせの文を区切りの印でつないで送り、返事を分けて返す
 * （2026-12-22 にトップの 85 件で比べ、1 件ずつ送ったときと同じ結果だった）。
 *
 * 送る量のほとんどは要素のタグ（class など）で、多いほど返事が遅い。そこで、
 * 続いたタグを短い印に置き換えて送り、返事で元に戻す（トップで 14 分の 1 になる）。
 */

const RUBY_API_PATH = "/api/v1/ruby";
/** 文と文の間に置く印。返事をこれで分ける */
const CUT = '<hr data-ruby-cut="">';
/** 1 回に送る、印に置き換えたあとの長さの目安（長いほど返事が遅い） */
const MAX_BATCH_LENGTH = 3000;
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
  packed: PackedHtml;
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

/** 続いたタグ。属性の値の中の「>」では切らない（innerHTML の値は必ず " で囲まれる） */
const TAG_RUN = /(?:<(?:"[^"]*"|[^">])*>\s*)*<(?:"[^"]*"|[^">])*>/g;
/** タグの代わりに置く印。文の中の「<」は &lt; になっているので、文とは混ざらない */
const MARK = /<i(\d+)>/g;

/** タグを印に置き換えた文と、元のタグ */
export interface PackedHtml {
  text: string;
  tags: string[];
}

export function packTags(html: string): PackedHtml {
  // もう付いているふりがなを印にすると、ただの文と見て二重に付くので、そのまま送る
  if (html.includes("<ruby")) return { text: html, tags: [] };
  const tags: string[] = [];
  const text = html.replace(TAG_RUN, (run) => {
    tags.push(run);
    return `<i${tags.length - 1}>`;
  });
  return { text, tags };
}

/** 印を元のタグに戻す。印が欠けた・順番が変わった・閉じタグが足されたときは null */
export function unpackTags(text: string, tags: readonly string[]) {
  let next = 0;
  let broken = /<\/i\d+>/.test(text);
  const html = text.replace(MARK, (_mark, index) => {
    if (Number(index) !== next) broken = true;
    next++;
    return tags[Number(index)] ?? "";
  });
  return broken || next !== tags.length ? null : html;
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
 * @param isPaused ふりがなを付けるのを止めているか（スイッチをオフにした・
 *   ブラウザの翻訳で訳されているあいだ）。返事を待つうちに止まったときも、空の文を返す。Rubyful は空なら何も
 *   書き込まない（失敗を返すと、やり直したあとに問い合わせたときの文を書き戻し、
 *   訳した文が日本語に戻ってしまう）
 */
export function createBatchRubyFetch(
  baseFetch: Fetch,
  isDone: (html: string) => boolean = () => false,
  isPaused: () => boolean = () => false
): Fetch {
  let waiting: Waiting[] = [];

  const sendOne = ({ input, init, resolve }: Waiting) =>
    resolve(baseFetch(input, init));

  const failAll = (group: Waiting[], reason: unknown) => {
    for (const w of group) w.resolve(Promise.reject(reason));
  };

  const sendGroup = async (group: Waiting[]) => {
    const [{ input, init, request }] = group;
    let response: Response;
    try {
      response = await baseFetch(input, {
        ...init,
        body: JSON.stringify({
          ...request,
          text: group.map((w) => w.packed.text).join(CUT),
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
      const text = (await response.json())?.data?.text;
      if (typeof text !== "string") throw new Error("返事に文が無い");
      const texts = text.split(CUT);
      if (texts.length !== group.length) throw new Error("数が合わない");
      group.forEach((w, i) => {
        const html = unpackTags(texts[i], w.packed.tags);
        // 印が崩れた文だけ、元のまま送り直す
        if (html === null) sendOne(w);
        else w.resolve(rubyResponse(html));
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
      (w) => w.packed.text.length,
      MAX_BATCH_LENGTH
    );
    for (const group of groups) void sendGroup(group);
  };

  return (input, init) => {
    const request = readRubyRequest(input, init);
    if (!request || !init) return baseFetch(input, init);
    if (isPaused()) return Promise.resolve(rubyResponse(""));
    if (isDone(request.text)) {
      return Promise.resolve(rubyResponse(request.text));
    }
    return new Promise<Response>((resolve) => {
      if (waiting.length === 0) window.setTimeout(flush, COLLECT_MS);
      waiting.push({
        input,
        init,
        request,
        packed: packTags(request.text),
        resolve,
      });
    }).then(
      (response) => (isPaused() ? rubyResponse("") : response),
      (error) => {
        if (isPaused()) return rubyResponse("");
        throw error;
      }
    );
  };
}
