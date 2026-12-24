/** 1 ページに出す件数。続きは次のページで出す。 */
export const SEARCH_PAGE_SIZE = 20;

/**
 * URL の page を読む。1〜999 の数だけを受け付け、それ以外は 1 ページ目にする。
 */
export function parseSearchPage(raw: string | null | undefined): number {
  return raw && /^[1-9][0-9]{0,2}$/.test(raw) ? Number(raw) : 1;
}

export type SearchPageRange = {
  /** 出しているページ（最後のページを超えた分は最後のページにする） */
  page: number;
  lastPage: number;
  /** 何件目から何件目までか（1 から数える。0 件なら 0） */
  from: number;
  to: number;
};

export function searchPageRange(
  total: number,
  requestedPage: number
): SearchPageRange {
  const lastPage = Math.max(1, Math.ceil(total / SEARCH_PAGE_SIZE));
  const page = Math.min(Math.max(1, requestedPage), lastPage);
  return {
    page,
    lastPage,
    from: total === 0 ? 0 : (page - 1) * SEARCH_PAGE_SIZE + 1,
    to: Math.min(page * SEARCH_PAGE_SIZE, total),
  };
}
