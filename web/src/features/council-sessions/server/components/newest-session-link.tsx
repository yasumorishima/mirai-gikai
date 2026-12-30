import "server-only";
import { Landmark } from "lucide-react";
import Link from "@/components/link";
import { PRESS_CLASS } from "@/components/press-style";
import { RowArrow } from "@/components/row-arrow";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import { withWesternYear } from "../../shared/utils/group-sessions-by-year";
import { getNewestSessionWithBills } from "../loaders/get-newest-session-with-bills";

/** 見せる議案が無いときの、次の行き先（読めなければ出さない） */
export async function NewestSessionLink({
  lead = "いちばん新しい",
}: {
  /** 回の名前の前に付ける言葉 */
  lead?: string;
}) {
  const newest = await getNewestSessionWithBills().catch(() => null);
  if (!newest) return null;
  return (
    <Link
      href={routes.sessionBills(newest.slug)}
      className={`flex min-h-12 items-center gap-3 rounded-2xl px-4 py-3 text-base font-bold ${PRESS_CLASS}`}
    >
      <Landmark className="size-5 shrink-0 text-primary-accent" aria-hidden />
      <span className="min-w-0 flex-1">
        <Phrased
          text={`${lead}${withWesternYear(newest.session.name)}の議案を見る（${newest.count}件）`}
        />
      </span>
      <RowArrow />
    </Link>
  );
}
