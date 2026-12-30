/**
 * 押せる行を並べる一覧。横の空いた広い画面では 2 列にし、となりの行と高さをそろえる。
 * 1 件だけのときは横いっぱいに出す。読む順は、左から右、次の段へ。使うページは main-layout.tsx の WIDE_PATHS に足し、PageBody を wide にする
 */
export const ROW_LIST_CLASS =
  "flex flex-col gap-2 wide:grid wide:grid-cols-2 wide:[&>*>a]:h-full wide:[&>:only-child]:col-span-2";
