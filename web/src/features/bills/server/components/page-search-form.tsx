import type { Route } from "next";
import Form from "@/components/form";
import { Button } from "@/components/ui/button";
import { SEARCH_QUERY_MAX_LENGTH } from "@/features/bills/shared/utils/search-query";
import { Phrased } from "@/lib/phrase/phrased";

/** 1 つのページの中だけを言葉で探す欄（条例・市の施設・市の工事） */
export function PageSearchForm({
  id,
  action,
  label,
  title,
  query,
}: {
  id: string;
  action: Route;
  /** 何の言葉で探せるか */
  label: string;
  /** 空のまま押したときの知らせ */
  title: string;
  /** いま打っている言葉。無しは空 */
  query: string;
}) {
  return (
    <Form action={action} role="search" className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm">
        <Phrased text={label} />
      </label>
      <div className="flex flex-wrap gap-2">
        <input
          id={id}
          type="search"
          name="q"
          required
          pattern=".*\S.*"
          title={title}
          defaultValue={query}
          maxLength={SEARCH_QUERY_MAX_LENGTH}
          // 16px 未満だと iPhone が入力時に拡大する
          className="h-12 big-text:h-[3rem] min-w-0 flex-1 basis-40 rounded-full border border-input bg-white px-5 text-base outline-hidden focus:border-black focus-visible:ring-[3px] focus-visible:ring-mirai-focus"
        />
        <Button type="submit" className="h-12 big-text:h-[3rem] px-6 text-base">
          探す
        </Button>
      </div>
    </Form>
  );
}
