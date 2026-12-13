import { createVerify, generateKeyPairSync } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import {
  createAppJwt,
  decodePrivateKey,
  getInstallationToken,
} from "./installation-token";

const { privateKey, publicKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  privateKeyEncoding: { type: "pkcs1", format: "pem" },
  publicKeyEncoding: { type: "spki", format: "pem" },
});

function decode(part: string) {
  return JSON.parse(Buffer.from(part, "base64url").toString("utf8"));
}

describe("createAppJwt", () => {
  it("RS256 で署名し、iss・iat・exp を入れる", () => {
    const jwt = createAppJwt("12345", privateKey, 1_000_000);
    const [h, p, s] = jwt.split(".");
    expect(decode(h)).toEqual({ alg: "RS256", typ: "JWT" });
    expect(decode(p)).toEqual({ iat: 999_940, exp: 1_000_540, iss: "12345" });
    const verifier = createVerify("RSA-SHA256");
    verifier.update(`${h}.${p}`);
    expect(verifier.verify(publicKey, Buffer.from(s, "base64url"))).toBe(true);
  });
});

describe("decodePrivateKey", () => {
  it("base64 の PEM を戻す", () => {
    expect(decodePrivateKey(Buffer.from(privateKey).toString("base64"))).toBe(
      privateKey
    );
  });

  it("PEM そのものはそのまま使い、\\n と書いた改行も戻す", () => {
    expect(decodePrivateKey(privateKey)).toBe(privateKey.trim());
    expect(decodePrivateKey(privateKey.trim().replace(/\n/g, "\\n"))).toBe(
      privateKey.trim()
    );
  });
});

describe("getInstallationToken", () => {
  const credentials = {
    appId: "12345",
    privateKey: Buffer.from(privateKey).toString("base64"),
    installationId: "678",
  };

  it("インストールトークンを返す", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ token: "ghs_test" }), { status: 201 })
      );
    await expect(getInstallationToken(credentials, fetchImpl)).resolves.toBe(
      "ghs_test"
    );
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe(
      "https://api.github.com/app/installations/678/access_tokens"
    );
    expect(init.method).toBe("POST");
    expect(init.headers.Authorization).toMatch(
      /^Bearer [\w-]+\.[\w-]+\.[\w-]+$/
    );
  });

  it("失敗したら例外を投げる", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(new Response("no", { status: 401 }));
    await expect(getInstallationToken(credentials, fetchImpl)).rejects.toThrow(
      "401"
    );
  });

  it("token が無い応答は例外にする", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(new Response("{}", { status: 201 }));
    await expect(
      getInstallationToken(credentials, fetchImpl)
    ).rejects.toThrow();
  });
});
