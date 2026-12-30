import type { Route } from "next";
import Link from "@/components/link";
import { billCardKey } from "@/features/bills/shared/utils/bill-card-key";
import { routes } from "@/lib/routes";
import type { BillWithContent } from "../../../shared/types";
import { BillCard } from "./bill-card";

interface BillListProps {
  bills: BillWithContent[];
}

export function BillList({ bills }: BillListProps) {
  if (bills.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">議案が見つかりませんでした</p>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      {bills.map((bill) => (
        <Link
          key={billCardKey(bill)}
          href={routes.billDetail(bill.id) as Route}
        >
          <BillCard bill={bill} />
        </Link>
      ))}
    </div>
  );
}
