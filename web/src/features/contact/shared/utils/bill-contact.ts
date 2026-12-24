import {
  CONTACT_CATEGORIES,
  CONTACT_LIMITS,
  type ContactCategory,
} from "../contact-categories";

export type ContactInitial = { category: ContactCategory; subject: string };

const BILL_CATEGORY: ContactCategory = CONTACT_CATEGORIES[1];

/**
 * 議案ページの「誤りを知らせる」から来たときに、初めから入れておく種類と件名。
 * 議案の番号は会期ごとに同じものがあるので、会期の名前も添える。
 */
export function contactInitialForBill(bill: {
  title: string;
  billNumber: string | null;
  sessionName: string | null;
}): ContactInitial {
  const where = [bill.sessionName, bill.billNumber].filter(Boolean).join(" ");
  const tail = `${where ? `（${where}）` : ""}について`;
  // 件名の上限を超えるときは題名の方を切る（番号は残す）
  const room = CONTACT_LIMITS.subject - tail.length - 2;
  const title =
    bill.title.length > room ? `${bill.title.slice(0, room - 1)}…` : bill.title;
  return { category: BILL_CATEGORY, subject: `「${title}」${tail}` };
}
