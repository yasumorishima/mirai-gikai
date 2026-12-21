import type { Route } from "next";
import Link from "next/link";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import type { UpcomingChangeMonth } from "../../shared/utils/upcoming-changes";
import { getUpcomingChanges } from "../loaders/get-upcoming-changes";

/** 「これから変わること」のページの中身 */
export async function UpcomingChanges() {
  return <UpcomingChangesView months={await getUpcomingChanges()} />;
}

/** 月ごとに、始まる日の順に並べる */
export function UpcomingChangesView({
  months,
}: {
  months: UpcomingChangeMonth[];
}) {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <h1 className="text-2xl font-bold">これから変わること</h1>
        <p className="leading-relaxed">
          市会で決まったきまりなどが、いつから始まるかを、日付の順に並べています。
        </p>
        <p className="text-sm leading-relaxed text-muted-foreground">
          やさしい言葉の説明（要約）がある議案のうち、始まる日が分かるものだけを載せています。要約は毎日少しずつ足しています。
        </p>
      </div>

      {months.length === 0 ? (
        <p className="rounded-2xl bg-white p-4">
          今は、これから始まる予定の議案はありません。
        </p>
      ) : (
        months.map((month) => (
          <section
            key={month.key}
            aria-labelledby={`month-${month.key}`}
            className="flex flex-col gap-4"
          >
            <h2 id={`month-${month.key}`} className="text-lg font-bold">
              {month.label}
            </h2>
            {month.days.map((day) => (
              <div key={day.date} className="flex flex-col gap-2">
                <h3 className="font-bold text-primary-accent">
                  {day.label}から
                </h3>
                <ul className="flex flex-col gap-2">
                  {day.items.map((item) => (
                    // 題名は説明の詳しさで変わるので、切り替えたら光らせる
                    <li
                      key={item.billId}
                      data-difficulty-content
                      className="rounded-2xl bg-white p-4"
                    >
                      <Link
                        href={routes.billDetail(item.billId) as Route}
                        className="block font-bold underline underline-offset-2"
                      >
                        <Phrased text={item.title} />
                      </Link>
                      {item.what && (
                        <p className="mt-1 text-sm">
                          この日から始まるもの：{item.what}
                        </p>
                      )}
                      {item.beforeVote && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          まだ採決の前です。可決されたときの予定です。
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        ))
      )}
    </div>
  );
}
