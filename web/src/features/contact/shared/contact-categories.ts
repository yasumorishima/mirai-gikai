/**
 * お問い合わせフォームの種類。画面とAPIで同じ一覧を使う。
 */
export const CONTACT_CATEGORIES = [
  "個人情報の確認・訂正・削除",
  "議案の内容の誤り",
  "サイトの不具合",
  "その他",
] as const;

export type ContactCategory = (typeof CONTACT_CATEGORIES)[number];

export const CONTACT_LIMITS = {
  subject: 200,
  detail: 5000,
  email: 254,
} as const;
