import Form from "next/form";
import { routes } from "@/lib/routes";
import { SEARCH_QUERY_MAX_LENGTH } from "../../shared/utils/search-query";

/**
 * 言葉で議案を探す入口（トップと検索ページ）。
 *
 * 本家は窓を開いてから打つが、最初から見えている入力欄のほうが迷わないので、
 * 欄とボタンをそのまま置く。送り先は /search?q=…
 *
 * 例は欄の中（placeholder）ではなく欄の下に出す。欄の中だと、狭い画面や
 * 文字を大きくしたときに途中で切れ、打ち始めると消えてしまう。
 */
export function BillSearchForm({
  defaultValue = "",
}: {
  defaultValue?: string;
}) {
  return (
    <Form
      action={routes.search()}
      role="search"
      className="flex flex-col gap-1.5"
    >
      <label htmlFor="bill-search-q" className="sr-only">
        議案を言葉で探す
      </label>
      <div className="flex gap-2 big-text:flex-wrap">
        <input
          id="bill-search-q"
          type="search"
          // 何も入れずに押したとき、ブラウザが欄を選んで知らせる（黙って何も起きないようにしない）
          required
          // 空白だけのときも知らせる
          pattern=".*\S.*"
          title="探したい言葉を入れてください"
          name="q"
          defaultValue={defaultValue}
          maxLength={SEARCH_QUERY_MAX_LENGTH}
          aria-describedby="bill-search-q-example"
          // 16px 未満だと iPhone が入力時に拡大する
          className="h-12 min-w-0 flex-1 big-text:basis-40 rounded-full border border-input bg-white px-5 text-base outline-hidden focus:border-black focus-visible:ring-[3px] focus-visible:ring-mirai-focus"
        />
        <button
          type="submit"
          className="h-12 shrink-0 cursor-pointer rounded-full bg-black forced-colors:border px-6 text-base font-bold text-white"
        >
          探す
        </button>
      </div>
      <p
        id="bill-search-q-example"
        className="px-5 text-sm text-mirai-text-secondary"
      >
        例：保育、道路、予算
      </p>
    </Form>
  );
}
