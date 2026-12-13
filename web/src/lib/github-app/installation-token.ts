import { createSign } from "node:crypto";

/**
 * GitHub App のインストールトークンを取得する。
 *
 * 依存パッケージを増やさないよう、App 用の JWT（RS256）は node:crypto で作る。
 * 秘密鍵は PEM を base64 にした文字列で受け取る（Vercel の環境変数に改行を入れないため）。
 *
 * @see https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-a-json-web-token-jwt-for-a-github-app
 */

function base64url(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=+$/, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

export function createAppJwt(
  appId: string,
  privateKeyPem: string,
  nowSeconds: number = Math.floor(Date.now() / 1000)
): string {
  const header = { alg: "RS256", typ: "JWT" };
  // 時計のずれに備えて 60 秒前から有効にし、有効期限は上限の 10 分より短い 9 分にする
  const payload = { iat: nowSeconds - 60, exp: nowSeconds + 540, iss: appId };
  const signingInput = `${base64url(JSON.stringify(header))}.${base64url(JSON.stringify(payload))}`;
  const signer = createSign("RSA-SHA256");
  signer.update(signingInput);
  signer.end();
  const signature = base64url(signer.sign(privateKeyPem));
  return `${signingInput}.${signature}`;
}

export type GitHubAppCredentials = {
  appId: string;
  /** PEM を base64 にした文字列。PEM そのもの（-----BEGIN で始まる）でも受け付ける */
  privateKey: string;
  installationId: string;
};

const TOKEN_TIMEOUT_MS = 10_000;

export function decodePrivateKey(value: string): string {
  const trimmed = value.trim();
  if (trimmed.startsWith("-----BEGIN")) {
    // 環境変数に改行を \n と書いて入れた場合にも戻す
    return trimmed.replace(/\\n/g, "\n");
  }
  return Buffer.from(trimmed, "base64").toString("utf8");
}

export async function getInstallationToken(
  credentials: GitHubAppCredentials,
  fetchImpl: typeof fetch = fetch
): Promise<string> {
  const privateKeyPem = decodePrivateKey(credentials.privateKey);
  const jwt = createAppJwt(credentials.appId, privateKeyPem);
  const res = await fetchImpl(
    `https://api.github.com/app/installations/${encodeURIComponent(credentials.installationId)}/access_tokens`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${jwt}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      signal: AbortSignal.timeout(TOKEN_TIMEOUT_MS),
    }
  );
  if (!res.ok) {
    throw new Error(`GitHub App token request failed: ${res.status}`);
  }
  const data = (await res.json()) as { token?: unknown };
  if (typeof data.token !== "string" || data.token === "") {
    throw new Error("GitHub App token response has no token");
  }
  return data.token;
}
