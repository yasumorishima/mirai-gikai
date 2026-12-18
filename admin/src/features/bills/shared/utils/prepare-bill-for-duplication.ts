import type { Bill, BillInsert } from "../types";

/**
 * 議案データから複製用のinsertデータを生成する
 * ID・タイムスタンプ・生成列（並び順・検索用の写し）を除去し、名前に「(複製)」を付与、ステータスをdraftに設定
 */
export function prepareBillForDuplication(originalBill: Bill): BillInsert {
  const {
    id: _,
    created_at: __,
    updated_at: ___,
    status_order: ____,
    publish_status_order: _____,
    name_search: ______,
    ...billWithoutId
  } = originalBill;

  return {
    ...billWithoutId,
    name: `${originalBill.name} (複製)`,
    publish_status: "draft",
    bill_number: "",
  };
}

/**
 * 議案コンテンツ配列から複製用のデータを生成する
 * IDと検索用の写しの列（生成列なので入れられない）を除去し、新しいbill_idを設定
 */
export function prepareBillContentsForDuplication<
  T extends {
    id: string;
    bill_id: string;
    title_search?: string | null;
    summary_search?: string | null;
  },
>(
  contents: T[],
  newBillId: string
): (Omit<T, "id" | "bill_id" | "title_search" | "summary_search"> & {
  bill_id: string;
})[] {
  return contents.map((content) => {
    const {
      id: _,
      bill_id: __,
      title_search: ___,
      summary_search: ____,
      ...contentData
    } = content;
    return {
      ...contentData,
      bill_id: newBillId,
    };
  });
}
