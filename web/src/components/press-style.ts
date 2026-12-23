/**
 * 色の決まり（サイト全体で同じ意味にする）
 * - 薄い青の地と青い枠：押せる
 * - 濃い青の地に白い字：いま選んでいる
 *   （中に図のある棒グラフや天気のカードは、名前の所だけを濃い青にする）
 * - 黒の地に白い字：その欄でいちばん主な動き（探す・送信するなど。Button の default）
 * - 灰色の枠（border-mirai-panel）：ただの欄。押せない
 */
export const PRESS_CLASS =
  "border border-mirai-press-border bg-mirai-press text-mirai-text transition-colors hover:bg-mirai-press-hover";

/** 選んでいる物の塗り。OS が色を決める表示（強制カラー）でも、選んだ物だけ色が変わるようにする */
export const SELECTED_FILL_CLASS =
  "bg-primary text-primary-foreground [&_svg]:text-inherit forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:forced-color-adjust-none";

export const PRESS_SELECTED_CLASS = `border border-primary ${SELECTED_FILL_CLASS} hover:bg-primary hover:text-primary-foreground forced-colors:hover:bg-[Highlight] forced-colors:hover:text-[HighlightText]`;
