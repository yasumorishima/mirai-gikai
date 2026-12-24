/** 読んでいる所を探す点（画面の幅・高さに対する割合。ヘッダーより下の、真ん中あたり） */
const PROBE_X = [0.25, 0.5];
const PROBE_Y = [0.4, 0.45, 0.5, 0.35, 0.55];

/**
 * いま画面で読んでいる所の要素（<ruby> は外すと無くなるので、その外側）。
 * カードのすき間に当たると一覧全体が返るので、何点か見て一番低いものを選ぶ
 */
function findReadingElement(): Element | null {
  let found: Element | null = null;
  let lowest = Number.POSITIVE_INFINITY;
  for (const y of PROBE_Y) {
    for (const x of PROBE_X) {
      const hit = document.elementFromPoint?.(
        window.innerWidth * x,
        window.innerHeight * y
      );
      const element = hit?.closest("ruby")?.parentElement ?? hit;
      if (!element?.closest("main")) continue;
      const { height } = element.getBoundingClientRect();
      if (height < lowest) {
        found = element;
        lowest = height;
      }
    }
  }
  return found;
}

/**
 * 行の高さが変わる書き換えをしても、読んでいた所が画面の同じ高さに残るようにする。
 * （ふりがなを外すと行が縮み、一覧では 1 枚分ほど上へずれていた）
 */
export function keepReadingPosition(change: () => void): void {
  const element = findReadingElement();
  if (!element || window.scrollY === 0) {
    change();
    return;
  }
  // ブラウザの自動の位置合わせと二重にならないよう、そのあいだだけ止める
  const { style } = document.documentElement;
  style.overflowAnchor = "none";
  const before = element.getBoundingClientRect().top;
  change();
  if (element.isConnected) {
    const moved = element.getBoundingClientRect().top - before;
    if (moved !== 0) window.scrollBy({ top: moved, behavior: "instant" });
  }
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => {
      style.overflowAnchor = "";
    });
  });
}
