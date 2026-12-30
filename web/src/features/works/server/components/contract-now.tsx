import { FilePenLine } from "lucide-react";
import { IconLabel } from "@/components/icon-label";
import Link from "@/components/link";
import { formatYen } from "@/features/money/shared/utils/budget-view";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import { formatDateJa } from "@/lib/utils/date";
import { type Contract, workTitle } from "../../shared/utils/works-view";

/** 「2027年3月31日（令和9年）」。すぐ下の本文は元号で書いてあるので、同じ日と分かるように */
const dateWithEra = (date: string) =>
  `${formatDateJa(date)}（令和${Number(date.slice(0, 4)) - 2018}年）`;

/** 契約の議案のページに出す、あとで変わった金額と期限（変わっていなければ出さない） */
export function ContractNow({
  contract,
  billId,
}: {
  contract: Contract;
  /** 見ている議案 */
  billId: string;
}) {
  const now = contract.changes[contract.changes.length - 1];
  if (!now) return null;
  // 何件かまとめた報告のページでは、どの契約のことかを書く
  const which =
    contract.billId === billId
      ? "この契約"
      : `「${workTitle(contract.title)}」`;
  const rows = [
    {
      label: "金額",
      before: formatYen(contract.yen),
      after: formatYen(now.yen),
    },
    {
      label: "期限",
      before: contract.until ? dateWithEra(contract.until) : "日付は未定",
      after: now.until ? dateWithEra(now.until) : "日付は未定",
    },
  ];
  const links = [
    ...(contract.billId === billId
      ? []
      : [
          {
            href: routes.billDetail(contract.billId),
            label: "もとの契約の議案",
          },
        ]),
    ...(now.billId === billId
      ? []
      : [
          {
            href: routes.billDetail(now.billId),
            label: "いちばん新しい変更の議案・報告",
          },
        ]),
  ];
  return (
    <section
      aria-labelledby="contract-now"
      className="flex flex-col gap-3 rounded-2xl border border-mirai-panel bg-white p-4"
    >
      <h2 id="contract-now" className="text-lg font-bold">
        <IconLabel icon={FilePenLine}>
          <Phrased text={`${which}の、いまの金額と期限`} />
        </IconLabel>
      </h2>
      <dl className="flex flex-col gap-3">
        {rows.map(({ label, before, after }) => (
          <div key={label} className="flex flex-col gap-0.5">
            <dt className="text-sm font-bold">{label}</dt>
            <dd className="text-lg font-bold">
              <Unbroken text={after} />
            </dd>
            <dd className="text-sm">
              {before === after ? (
                "決めたときと同じ"
              ) : (
                <Unbroken text={`決めたときは ${before}`} />
              )}
            </dd>
          </div>
        ))}
      </dl>
      <p className="text-sm">
        <Phrased text="市会に出された議案と報告から分かる、いちばん新しい内容です。" />
      </p>
      {links.map(({ href, label }) => (
        <div key={href}>
          <Link
            href={href}
            className="inline-flex min-h-11 items-center text-base font-bold text-primary-accent underline underline-offset-4"
          >
            <span>{label}</span>
          </Link>
        </div>
      ))}
    </section>
  );
}

/** （）の中の額や日付を、途中で折り返さない */
function Unbroken({ text }: { text: string }) {
  const at = text.indexOf("（");
  if (at < 0) return text;
  return (
    <span>
      {text.slice(0, at)}
      <wbr />
      <span className="whitespace-nowrap">{text.slice(at)}</span>
    </span>
  );
}
