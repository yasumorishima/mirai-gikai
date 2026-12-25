import { ArrowRight, Building2 } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { PRESS_CLASS } from "@/components/press-style";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import {
  type FacilityKind,
  facilityKindLabel,
} from "../../shared/utils/facilities-view";

/** 指定管理者の議案のページから、同じ種類の施設の一覧へ行くリンク */
export function FacilityListLink({ kind }: { kind: FacilityKind }) {
  return (
    <Link
      href={`${routes.facilities(kind)}#facilities-list` as Route}
      className={`flex items-center gap-3 rounded-2xl px-4 py-3 print:hidden ${PRESS_CLASS}`}
    >
      <Building2 className="size-7 shrink-0 text-primary-accent" aria-hidden />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-bold">
          <Phrased text="市の施設をまかせる相手の一覧" />
        </span>
        <span className="text-sm">
          <Phrased text={`${facilityKindLabel(kind)}を、まとめて見る`} />
        </span>
      </span>
      <ArrowRight className="size-5 shrink-0 text-primary-accent" aria-hidden />
    </Link>
  );
}
