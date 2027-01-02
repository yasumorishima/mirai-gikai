/** ページのスクリプトを読み込めなかった印（html に付く） */
export const SCRIPT_FAILED_ATTR = "data-script-failed";
/** 押すとページを読み直すボタン。React が動かなくても効く */
export const RELOAD_ATTR = "data-reload";
/** 知らせの文。「読み直す」を押しても届かないとき、書き替える */
export const RELOAD_NOTE_ATTR = "data-reload-note";
/** 「読み直す」を押してから開き直すまで、書いた文を取っておく名前（戻したらすぐ消す） */
export const TYPED_KEY = "typed-before-reload";
/** globals.css の「覚えている設定が入の人のスイッチ」と同じ */
const SAVED_ON_SWITCHES =
  '[data-early-level="hard"] [id$="-difficulty-toggle"],[data-saved-ruby] [data-saved-switch="ruby"],.dark [data-saved-switch="dark"]';

/**
 * ページのスクリプトが届く前に押したボタンを、覚えておいて、動き始めたら押し直す。
 *
 * 遅い回線では、ページが見えてからボタンが動くまで 5 秒ほどかかる。そのあいだに押しても
 * 何も起きず、お問い合わせの「送信する」では書いた文ごと消えていた。
 */

/** 押されて、動き始めるのを待っているボタンの印（globals.css で薄くする） */
export const EARLY_PRESS_ATTR = "data-early-press";

/** スクリプトが無いと送れない form の印。届く前の送信を止めて、動き始めてから送る */
export const NEEDS_SCRIPT_ATTR = "data-needs-script";

/** 覚えた押しもの。選ぶ欄（select）は、選んだ値も */
export type EarlyPress = [element: HTMLElement, value?: string];

declare global {
  interface Window {
    /** 覚えるのをやめて、それまでに押されたものを順に返す。2 回目からは空 */
    __takeEarlyPresses?: () => EarlyPress[];
    /** 「読み直す」の前に書いた文を、欄に戻す（1 回だけ） */
    __restoreTyped?: () => void;
  }
}

/**
 * head に置くスクリプト。同じボタンを何度押しても 1 回と数える
 * （動かないと思って押し直した人の、開く・閉じるが打ち消し合わないように）。
 *
 * React は、動き始める途中に押されたボタンを、その場で動かして自分で受け取る。
 * そのときは（取り出すのが、押した出来事の中になる）、押し直すと 2 回になるので外す。
 * form の送信はこちらで止めてしまっているので、外さない。
 *
 * 押したあとに入力欄へ移ったら、覚えたボタンは取り消す（打っている途中でメニューが開いて
 * 続きの字が消えたり、書きかけの文が送られたりしないように）。押し直すまでは取り消せる
 *
 * スクリプトが届かなかったら、覚えたものを捨てて知らせを出す（ScriptFailedNotice）。
 * 「読み直す」は、先に届くかを確かめる（電波が無いまま読み直すと、読んでいたページが消える）
 * 覚えている設定が「入」のスイッチは、読み上げでも初めから「オン」と伝わるようにする
 */
export const EARLY_PRESS_SCRIPT = `(function(){var l=[],taken=false,failed=false;
function drop(t){l=l.filter(function(x){return x[0]!==t})}
function held(b){return b.form&&b.type==="submit"}
function find(e){var t=e.target;return t&&t.closest?t.closest("button"):null}
function press(e){var b=find(e);if(!b)return;if(held(b)){if(!b.form.hasAttribute("${NEEDS_SCRIPT_ATTR}"))return;e.preventDefault()}if(failed)return;drop(b);l.push([b]);b.setAttribute("${EARLY_PRESS_ATTR}","")}
function pick(e){var t=e.target;if(!t||t.tagName!=="SELECT")return;drop(t);l.push([t,t.value])}
function cancel(e){var t=e.target;if(!t||!/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))return;
var m=document.querySelectorAll("[${EARLY_PRESS_ATTR}]");l=l.filter(function(x){return x.length>1});m.forEach(function(b){b.removeAttribute("${EARLY_PRESS_ATTR}")});
if(taken&&!m.length){removeEventListener("focusin",cancel,true);removeEventListener("input",cancel,true)}}
addEventListener("focusin",cancel,true);addEventListener("input",cancel,true);
addEventListener("click",press,true);addEventListener("change",pick,true);
addEventListener("error",function(e){var t=e.target;if(taken||!t||t.tagName!=="SCRIPT"||!/\\/_next\\//.test(t.src))return;
failed=true;cancel({target:document.createElement("input")});document.documentElement.setAttribute("${SCRIPT_FAILED_ATTR}","")},true);
addEventListener("click",function(e){if(!e.target.closest||!e.target.closest("[${RELOAD_ATTR}]"))return;
fetch(location.href,{method:"HEAD",cache:"no-store"}).then(function(r){if(!r.ok)throw 0;
var v={};document.querySelectorAll("[${NEEDS_SCRIPT_ATTR}] :is(input:not([type=checkbox]),select,textarea)[id]").forEach(function(f){if(f.value)v[f.id]=f.value});
try{if(Object.keys(v).length)sessionStorage.setItem("${TYPED_KEY}",JSON.stringify(v))}catch(x){}location.reload()}).catch(function(){
document.querySelectorAll("[${RELOAD_NOTE_ATTR}]").forEach(function(n){n.textContent="まだ届きません。少し待ってから、もう一度押してください。"})})});
window.__restoreTyped=function(){try{var v=JSON.parse(sessionStorage.getItem("${TYPED_KEY}")||"{}");
for(var id in v){var f=document.getElementById(id);if(f){f.value=v[id];sessionStorage.removeItem("${TYPED_KEY}")}}}catch(x){}};
document.addEventListener("DOMContentLoaded",function(){if(taken)return;window.__restoreTyped();document.querySelectorAll('${SAVED_ON_SWITCHES}').forEach(function(s){s.setAttribute("aria-checked","true")})});
window.__takeEarlyPresses=function(){taken=true;document.documentElement.removeAttribute("${SCRIPT_FAILED_ATTR}");removeEventListener("click",press,true);removeEventListener("change",pick,true);
var e=window.event,b=e&&e.type==="click"?find(e):null;if(b&&!held(b)){drop(b);b.removeAttribute("${EARLY_PRESS_ATTR}")}
var r=l;l=[];return r}})()`;

/** 覚えた押しものを、押した順に押し直す */
export function replayEarlyPresses(presses: readonly EarlyPress[]) {
  for (const [element, value] of presses) {
    if (!element.isConnected) continue;
    if (element instanceof HTMLSelectElement) {
      if (value !== undefined) element.value = value;
      element.dispatchEvent(new Event("change", { bubbles: true }));
    } else if (element.hasAttribute(EARLY_PRESS_ATTR)) {
      // 印が無いのは、取り消されたもの
      element.removeAttribute(EARLY_PRESS_ATTR);
      element.click();
    }
  }
}
