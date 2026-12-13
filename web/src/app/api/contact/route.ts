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

function readConfig() {
  const appId = process.env.CONTACT_GITHUB_APP_ID;
  const privateKeyBase64 = process.env.CONTACT_GITHUB_APP_PRIVATE_KEY;
  const installationId = process.env.CONTACT_GITHUB_APP_INSTALLATION_ID;
  const inboxRepo = process.env.CONTACT_INBOX_REPO;
  if (
    !appId ||
    !privateKeyBase64 ||
    !installationId ||
    !inboxRepo ||
    !/^[\w.-]+\/[\w.-]+$/.test(inboxRepo)
  ) {
    return null;
  }
  return { appId, privateKeyBase64, installationId, inboxRepo };
}

export async function POST(req: Request) {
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

  let data: unknown;
  try {
    const text = await req.text();
    if (Buffer.byteLength(text, "utf8") > MAX_BODY_BYTES) {
      return jsonResponse({ error: "内容が長すぎます。" }, 413);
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
    // 隠し欄が埋まっている送信は、受け付けたように見せて捨てる
    return jsonResponse({ ok: true }, 201);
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
      }
    );
    if (!res.ok) {
      console.error("Contact issue creation failed", res.status);
      return jsonResponse(
        {
          error: "送信に失敗しました。しばらく時間をおいてからお試しください。",
        },
        502
      );
    }
  } catch (error) {
    console.error("Contact submission error", error);
    return jsonResponse(
      { error: "送信に失敗しました。しばらく時間をおいてからお試しください。" },
      502
    );
  }

  return jsonResponse({ ok: true }, 201);
}
