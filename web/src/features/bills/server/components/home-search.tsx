import { BillSearchForm } from "../../client/components/bill-search-form";
import type { ThemeChip } from "../../shared/utils/theme-chips";
import { FindFolds } from "./find-folds";

/** トップの「議案を探す」。言葉の欄と、4 つのボタン（探すページと同じ） */
export function HomeSearch({ themes }: { themes: ThemeChip[] }) {
  return (
    <section
      aria-labelledby="home-search-heading"
      className="flex flex-col gap-2 print:hidden"
    >
      <h2
        id="home-search-heading"
        className="text-[1.375rem] font-bold leading-[1.48] text-black"
      >
        議案を探す
      </h2>
      <div className="flex flex-col gap-2 rounded-2xl border border-mirai-panel bg-white p-4">
        <BillSearchForm />
        <FindFolds themes={themes} />
      </div>
    </section>
  );
}
