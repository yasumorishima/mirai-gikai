import type { ScrapedSession } from "./types";

type SubmittedOnCorrection = {
  slug: string;
  billNumbers: string[];
  /** 市のページの本文に書いてある日付 */
  from: string;
  /** 議案の PDF や、同じページの目次に書いてある日付 */
  to: string;
};

/**
 * 市のページの日付の見出しが誤っている議案。
 * r07-2 は、本文の「諮問」から「契約の変更」までの見出しが「5月15日提出」だが、
 * 同じページの目次と議案の PDF は「5月23日提出」。
 * 諮問市第1号は PDF が無いので、目次と委員会付託区分表（5月23日上程）で確かめた。
 */
const SUBMITTED_ON_CORRECTIONS: SubmittedOnCorrection[] = [
  {
    slug: "r07-2",
    billNumbers: [
      "諮問市第1号",
      ...Array.from({ length: 11 }, (_, i) => `市第${i + 2}号議案`),
    ],
    from: "2025-05-15",
    to: "2025-05-23",
  },
];

type NameCorrection = {
  slug: string;
  billNumber: string;
  /** 市のページに書いてある議案名 */
  from: string;
  /** 議案の PDF に書いてある議案名 */
  to: string;
};

/** 市のページの議案名に字の抜けがある議案（議案の PDF で確かめた） */
const NAME_CORRECTIONS: NameCorrection[] = [
  {
    slug: "r06-1",
    billNumber: "市第114号議案",
    from: "よこはま保健医療プラ2024の策定",
    to: "よこはま保健医療プラン2024の策定",
  },
];

/** 市のページの誤りを直す。ページの側が直っていれば何もしない */
export function applySourceCorrections(
  session: ScrapedSession
): ScrapedSession {
  const dates = SUBMITTED_ON_CORRECTIONS.filter((c) => c.slug === session.slug);
  const names = NAME_CORRECTIONS.filter((c) => c.slug === session.slug);
  if (dates.length === 0 && names.length === 0) return session;
  return {
    ...session,
    bills: session.bills.map((bill) => {
      const date = dates.find(
        (c) =>
          c.billNumbers.includes(bill.billNumber) && c.from === bill.submittedOn
      );
      const name = names.find(
        (c) => c.billNumber === bill.billNumber && c.from === bill.name
      );
      if (!date && !name) return bill;
      return {
        ...bill,
        submittedOn: date?.to ?? bill.submittedOn,
        name: name?.to ?? bill.name,
      };
    }),
  };
}
