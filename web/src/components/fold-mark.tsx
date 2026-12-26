// 下の文字はサーバーの部品からも使うので、"use client" のファイルとは分ける
export { FoldMark } from "./fold-mark-view";

/** FoldMark を右端に置く、1 行の <summary>。行のどこを押しても開く */
export const FOLD_SUMMARY_CLASS =
  "flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 text-base font-bold text-black big-text:flex-wrap big-text:py-2 large-font:max-[359px]:flex-wrap large-font:max-[359px]:py-2 [&::-webkit-details-marker]:hidden";

/** 見出しと、閉じたままでも読める一言を左に、FoldMark（row-span-2 で包む）を右に置く <summary> */
export const FOLD_SUMMARY_GIST_CLASS =
  "grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 p-4 big-text:grid-cols-1 big-text:justify-items-start [&::-webkit-details-marker]:hidden";
