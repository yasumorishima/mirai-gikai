import {
  CONTACT_CATEGORIES,
  CONTACT_LIMITS,
  type ContactCategory,
  HONEYPOT_FIELD,
} from "../shared/contact-categories";

export type ContactSubmission = {
  category: ContactCategory;
  subject: string;
  detail: string;
  replyEmail: string;
};

export type ParseResult =
  | { ok: true; value: ContactSubmission }
  | { ok: true; spam: true }
  | { ok: false; error: string };

// 形式の確認は「@ の前後に空白以外があり、後ろに . がある」程度にとどめる。
// Issue の本文でバッククォートに包むため、バッククォートを含むアドレスは受け付けない
const EMAIL_PATTERN = /^[^\s@`]+@[^\s@`]+\.[^\s@`]+$/;

/**
 * フォームから届いた JSON を確かめて、Issue にできる形にする。
 *
 * 隠し欄（HONEYPOT_FIELD）に値が入っていたら、送信したように見せて何もしない。
 */
export function parseContactSubmission(data: unknown): ParseResult {
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    return { ok: false, error: "リクエストの形式が正しくありません。" };
  }
  const record = data as Record<string, unknown>;
  const { category, subject, detail, replyEmail, consent } = record;
  const honeypot = record[HONEYPOT_FIELD];

  if (typeof honeypot === "string" && honeypot.trim() !== "") {
    return { ok: true, spam: true };
  }

  if (
    typeof category !== "string" ||
    typeof subject !== "string" ||
    typeof detail !== "string" ||
    (replyEmail !== undefined &&
      replyEmail !== null &&
      typeof replyEmail !== "string")
  ) {
    return { ok: false, error: "リクエストの形式が正しくありません。" };
  }
  if (!(CONTACT_CATEGORIES as readonly string[]).includes(category)) {
    return { ok: false, error: "お問い合わせの種類を選んでください。" };
  }
  const trimmedSubject = subject.trim();
  const trimmedDetail = detail.trim();
  if (trimmedSubject === "" || trimmedDetail === "") {
    return { ok: false, error: "件名と内容は必須です。" };
  }
  if (trimmedSubject.length > CONTACT_LIMITS.subject) {
    return {
      ok: false,
      error: `件名は${CONTACT_LIMITS.subject}文字以内で入力してください。`,
    };
  }
  if (trimmedDetail.length > CONTACT_LIMITS.detail) {
    return {
      ok: false,
      error: `内容は${CONTACT_LIMITS.detail}文字以内で入力してください。`,
    };
  }
  const email = typeof replyEmail === "string" ? replyEmail.trim() : "";
  if (email !== "") {
    if (email.length > CONTACT_LIMITS.email || !EMAIL_PATTERN.test(email)) {
      return { ok: false, error: "返信先のメールアドレスを確認してください。" };
    }
    if (consent !== true) {
      return {
        ok: false,
        error: "返信のためにメールアドレスを使うことへの同意が必要です。",
      };
    }
  }
  return {
    ok: true,
    value: {
      category: category as ContactCategory,
      subject: trimmedSubject,
      detail: trimmedDetail,
      replyEmail: email,
    },
  };
}

/**
 * 利用者が書いた文をコードブロックに入れる。
 * コードブロックの中では @メンションや #番号のリンクが働かず、
 * Markdown として解釈されないため、書かれたとおりに残る。
 */
function fence(text: string): string {
  // 本文に ~ が続いていても閉じないよう、本文より長いフェンスを使う
  const longestRun = Math.max(
    0,
    ...Array.from(text.matchAll(/~+/g), (m) => m[0].length)
  );
  const marker = "~".repeat(Math.max(3, longestRun + 1));
  return `${marker}text\n${text}\n${marker}`;
}

/** 運営者が読みやすいよう、受付日時は日本時間で書く（例 2026-12-13 21:00:00 JST） */
export function formatJst(date: Date): string {
  const jst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
  return `${jst.toISOString().slice(0, 19).replace("T", " ")} JST`;
}

export function buildContactIssue(
  submission: ContactSubmission,
  receivedAt: Date
): { title: string; body: string } {
  // 件名の改行は 1 行にまとめる（Issue のタイトルは 1 行）
  const oneLineSubject = submission.subject.replace(/\s+/g, " ");
  const lines = [
    `**種類**: ${submission.category}`,
    `**受付日時**: ${formatJst(receivedAt)}`,
    `**返信先**: ${submission.replyEmail === "" ? "（なし）" : `\`${submission.replyEmail}\``}`,
    "",
    "**件名**",
    fence(submission.subject),
    "",
    "**内容**",
    fence(submission.detail),
  ];
  return {
    title: `[${submission.category}] ${oneLineSubject}`,
    body: lines.join("\n"),
  };
}
