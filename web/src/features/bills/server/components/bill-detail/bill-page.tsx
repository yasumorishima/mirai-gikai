import { notFound } from "next/navigation";
import { fixPageLevel } from "@/features/bill-difficulty/server/utils/page-level";
import type { DifficultyLevelEnum } from "@/features/bill-difficulty/shared/types";
import { getBillById } from "../../loaders/get-bill-by-id";
import { BillDetailLayout } from "./bill-detail-layout";

/** 議案ページの中身。詳しさは cookie ではなく、呼び出すページが決める（ためられるように） */
export async function BillPage({
  id,
  level,
}: {
  id: string;
  level: DifficultyLevelEnum;
}) {
  fixPageLevel(level);
  const bill = await getBillById(id);
  if (!bill) notFound();
  return <BillDetailLayout bill={bill} currentDifficulty={level} />;
}
