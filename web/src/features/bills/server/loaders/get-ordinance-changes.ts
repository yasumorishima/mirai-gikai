import "server-only";
// 議案ごとの、変わる条例（packages/yokohama-data の build-ordinance-changes で、市の議案の PDF から作る）
import ordinanceChanges from "../../../../../../data/yokohama/ordinance-changes.json";
import {
  createOrdinanceSource,
  type OrdinanceChange,
} from "../../shared/utils/ordinance-source";

const entries = ordinanceChanges as {
  billId: string;
  changes: OrdinanceChange[];
  unread?: true;
}[];

export const ordinanceSource = createOrdinanceSource(entries);

/** PDF の文字が読めず、変わる条例が分からない議案の id */
export const unreadOrdinanceBillIds: ReadonlySet<string> = new Set(
  entries.flatMap(({ billId, unread }) => (unread ? [billId] : []))
);
