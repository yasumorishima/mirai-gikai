import { isContactRateLimited } from "@/features/contact/server/contact-rate-limit";
import {
  buildContactIssue,
  parseContactSubmission,
} from "@/features/contact/server/contact-submission";
import { jsonResponse } from "@/lib/api/response";
import { getInstallationToken } from "@/lib/github-app/installation-token";

/**
 * お問い合わせフォームの受け口。
 *
 * 内容は非公開リポジトリ（CONTACT_INBOX_REPO）の Issue として届く。
 * 通知は、そのリポジトリを Watch している運営者に GitHub からメールで届く。
 * サイトのソースは公開リポジトリなので、届け先を公開側の Issue にはしない。
 */

const MAX_BODY_BYTES = 64 * 1024;
const GITHUB_TIMEOUT_MS = 10_000;
// owner/name の形だけを通す（先頭の . を弾き、../ で別の API に向かないようにする）
const REPO_PATTERN = /^[\w-][\w.-]*\/[\w-][\w.-]*$/;

function readConfig() {
  const appId = process.env.CONTACT_GITHUB_APP_ID;
  const privateKey = process.env.CONTACT_GITHUB_APP_PRIVATE_KEY;
  const installationId = process.env.CONTACT_GITHUB_APP_INSTALLATION_ID;
  const inboxRepo = process.env.CONTACT_INBOX_REPO;
  if (
    !appId ||
    !privateKey ||
    !installationId ||
    !inboxRepo ||
    !REPO_PATTERN.test(inboxRepo)
  ) {
    return null;
  }
  return { appId, privateKey, installationId, inboxRepo };
}

const tooLarge = () => jsonResponse({ error: "内容が長すぎます。" }, 413);
const sendFailed = () =>
  jsonResponse(
    { error: "送信に失敗しました。しばらく時間をおいてからお試しください。" },
    502
  );

export async function POST(req: Request) {
  // 本文を読む前に、申告された大きさで弾く
  const declared = Number(req.headers.get("content-length") ?? "0");
  if (declared > MAX_BODY_BYTES) {
    return tooLarge();
  }

  let data: unknown;
  try {
    const text = await req.text();
    if (Buffer.byteLength(text, "utf8") > MAX_BODY_BYTES) {
      return tooLarge();
    }
    data = JSON.parse(text);
  } catch {
    return jsonResponse({ error: "リクエストの形式が正しくありません。" }, 400);
  }

  const parsed = parseContactSubmission(data);
  if (!parsed.ok) {
    return jsonResponse({ error: parsed.error }, 400);
  }
  if ("spam" in parsed) {
    // 隠し欄が埋まっている送信は、受け付けたように見せて捨てる（件数だけ残す）
    console.warn("contact honeypot hit");
    return jsonResponse({ ok: true }, 201);
  }

  // 回数は、検証を通った送信だけ数える（入力の誤りでやり直した人を締め出さない）
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown";
  if (isContactRateLimited(ip)) {
    return jsonResponse(
      {
        error:
          "送信回数の上限に達しました。しばらく時間をおいてからお試しください。",
      },
      429
    );
  }

  const config = readConfig();
  if (!config) {
    console.error("Contact form is not configured");
    return jsonResponse(
      {
        error:
          "現在お問い合わせを受け付けられません。時間をおいてからお試しください。",
      },
      503
    );
  }

  try {
    const token = await getInstallationToken(config);
    const issue = buildContactIssue(parsed.value, new Date());
    const res = await fetch(
      `https://api.github.com/repos/${config.inboxRepo}/issues`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(issue),
        signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
      }
    );
    if (!res.ok) {
      console.error("Contact issue creation failed", res.status);
      return sendFailed();
    }
  } catch (error) {
    console.error("Contact submission error", error);
    return sendFailed();
  }

  return jsonResponse({ ok: true }, 201);
}
