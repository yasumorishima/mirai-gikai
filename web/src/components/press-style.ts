/**
 * 色の決まり（サイト全体で同じ意味にする）
 * - 青い枠と青い字（地は白）：押せる
 * - 青の地に白い字：いま選んでいる
 *   （中に図のある棒グラフや天気のカードは、名前の所だけを青にする）
 * - 紺の塗り（bg-mirai-main）：その欄でいちばん主な動き（探す・送信するなど。Button の default）と、
 *   決まった議案の結果。否決・不採択などは同じ色の枠だけにする
 * - 黄の塗り（bg-mirai-key）：「あと◯日」など日付に関わる大事な所と、結果待ちの議案だけ。1 画面に 1〜2 個
 * - 紺の帯（bg-mirai-header と mirai-on-dark）：上の帯とフッター
 * - 灰色の枠（border-mirai-panel）：ただの欄。押せない
 */
export const PRESS_CLASS =
  "border border-mirai-press-border bg-mirai-press text-primary-accent transition-colors hover:bg-mirai-press-hover";

/** 選んでいる物の塗り。OS が色を決める表示（強制カラー）でも、選んだ物だけ色が変わるようにする */
export const SELECTED_FILL_CLASS =
  "bg-primary text-primary-foreground [&_svg]:text-inherit forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:forced-color-adjust-none";

export const PRESS_SELECTED_CLASS = `border border-primary ${SELECTED_FILL_CLASS} hover:bg-primary hover:text-primary-foreground forced-colors:hover:bg-[Highlight] forced-colors:hover:text-[HighlightText]`;
