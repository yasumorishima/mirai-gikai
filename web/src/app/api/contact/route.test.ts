import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetContactRateLimit } from "@/features/contact/server/contact-rate-limit";

const getInstallationToken = vi.fn();
vi.mock("@/lib/github-app/installation-token", () => ({
  getInstallationToken,
}));

const ENV = {
  CONTACT_GITHUB_APP_ID: "1",
  CONTACT_GITHUB_APP_PRIVATE_KEY: "a2V5",
  CONTACT_GITHUB_APP_INSTALLATION_ID: "2",
  CONTACT_INBOX_REPO: "owner/inbox",
};

const valid = {
  category: "その他",
  subject: "件名",
  detail: "内容",
  replyEmail: "",
  consent: false,
  hp_x7q: "",
};

function post(body: unknown, ip = "203.0.113.1") {
  return new Request("http://localhost/api/contact", {
    method: "POST",
    headers: { "x-forwarded-for": ip },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("POST /api/contact", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    resetContactRateLimit();
    vi.clearAllMocks();
    for (const [k, v] of Object.entries(ENV)) vi.stubEnv(k, v);
    vi.stubGlobal("fetch", fetchMock);
    getInstallationToken.mockResolvedValue("ghs_test");
    fetchMock.mockResolvedValue(new Response("{}", { status: 201 }));
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("受け付けた内容を非公開リポジトリの Issue にする", async () => {
    const { POST } = await import("./route");
    const res = await POST(post(valid));
    expect(res.status).toBe(201);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.github.com/repos/owner/inbox/issues");
    expect(init.headers.Authorization).toBe("Bearer ghs_test");
    expect(JSON.parse(init.body).title).toBe("[その他] 件名");
  });

  it("隠し欄が埋まっていたら 201 を返すが Issue は作らない", async () => {
    const { POST } = await import("./route");
    const res = await POST(post({ ...valid, hp_x7q: "spam" }));
    expect(res.status).toBe(201);
    expect(getInstallationToken).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("壊れた JSON は 400", async () => {
    const { POST } = await import("./route");
    expect((await POST(post("{"))).status).toBe(400);
  });

  it("検証に通らない送信は 400 で、Issue は作らない", async () => {
    const { POST } = await import("./route");
    const res = await POST(post({ ...valid, subject: "" }));
    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("64KB を超える本文は 413", async () => {
    const { POST } = await import("./route");
    const res = await POST(post({ ...valid, detail: "a".repeat(70_000) }));
    expect(res.status).toBe(413);
  });

  it("設定が無ければ 503 で、GitHub に問い合わせない", async () => {
    vi.stubEnv("CONTACT_INBOX_REPO", "");
    const { POST } = await import("./route");
    expect((await POST(post(valid))).status).toBe(503);
    expect(getInstallationToken).not.toHaveBeenCalled();
  });

  it.each([
    "owner/inbox/../x",
    "../..",
    ".x/inbox",
  ])("届け先の書式がおかしければ 503（%s）", async (repo) => {
    vi.stubEnv("CONTACT_INBOX_REPO", repo);
    const { POST } = await import("./route");
    expect((await POST(post(valid))).status).toBe(503);
  });

  it("Issue の作成に失敗したら 502", async () => {
    fetchMock.mockResolvedValue(new Response("x", { status: 403 }));
    const { POST } = await import("./route");
    expect((await POST(post(valid))).status).toBe(502);
  });

  it("トークン取得で例外が出たら 502", async () => {
    getInstallationToken.mockRejectedValue(new Error("boom"));
    const { POST } = await import("./route");
    expect((await POST(post(valid))).status).toBe(502);
  });

  it("申告された大きさが 64KB を超えたら本文を読まずに 413", async () => {
    const { POST } = await import("./route");
    const req = new Request("http://localhost/api/contact", {
      method: "POST",
      headers: { "content-length": String(70_000) },
      body: JSON.stringify(valid),
    });
    expect((await POST(req)).status).toBe(413);
  });

  it("入力の誤りや送信失敗は回数に数えない", async () => {
    const { POST } = await import("./route");
    for (let i = 0; i < 6; i++) {
      expect(
        (await POST(post({ ...valid, subject: "" }, "192.0.2.9"))).status
      ).toBe(400);
    }
    expect((await POST(post(valid, "192.0.2.9"))).status).toBe(201);
  });

  it("同じ IP から 1 時間に 6 回目は 429", async () => {
    const { POST } = await import("./route");
    for (let i = 0; i < 5; i++) {
      expect((await POST(post(valid, "198.51.100.7"))).status).toBe(201);
    }
    expect((await POST(post(valid, "198.51.100.7"))).status).toBe(429);
    expect((await POST(post(valid, "198.51.100.8"))).status).toBe(201);
  });
});
