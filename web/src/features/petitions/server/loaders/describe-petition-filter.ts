import "server-only";
import { getThemeTags } from "@/features/bills/server/loaders/get-bill-facts";
import { splitThemeLabel } from "@/features/bills/shared/utils/theme-label";
import { eraYear } from "@/features/bills/shared/utils/ward-years";
import { countResults, petitionYear } from "../../shared/utils/petition-view";
import { getPetitions } from "./get-petitions";

/** 請願の一覧を絞っている条件（「取り下げ・令和5年」）。知らない値は入れない。絞っていなければ空 */
export async function describePetitionFilter({
  tag,
  result,
  year,
}: {
  tag?: string;
  result?: string;
  year?: string;
}): Promise<string> {
  const [all, tags] = await Promise.all([getPetitions(), getThemeTags()]);
  const theme = tags.find((t) => t.id === tag);
  // 一覧と同じく、テーマで絞っているときは結果では絞らない
  const picked =
    theme === undefined &&
    countResults(all).find((r) => r.label === result)?.label;
  const pickedYear = all
    .map(petitionYear)
    .find((y) => y !== null && String(y) === year);
  return [
    theme && splitThemeLabel(theme.label).text,
    picked,
    pickedYear && eraYear(pickedYear),
  ]
    .filter(Boolean)
    .join("・");
}
