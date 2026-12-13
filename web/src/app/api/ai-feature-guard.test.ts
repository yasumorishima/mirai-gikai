import { beforeEach, describe, expect, it, vi } from "vitest";

const features = { aiChat: false, aiInterview: false };

vi.mock("@/config/site.config", () => ({
  siteConfig: { features },
}));

const handleChatRequest = vi.fn();
const handleInterviewChatRequest = vi.fn();
const completeInterviewSession = vi.fn();
const getChatSupabaseUser = vi.fn();

vi.mock("@/features/chat/server/services/handle-chat-request", () => ({
  handleChatRequest,
}));
vi.mock(
  "@/features/interview-session/server/services/handle-interview-chat-request",
  () => ({ handleInterviewChatRequest })
);
vi.mock(
  "@/features/interview-session/server/services/complete-interview-session",
  () => ({ completeInterviewSession })
);
vi.mock(
  "@/features/interview-session/server/utils/verify-session-ownership",
  () => ({
    verifySessionOwnership: vi.fn(),
  })
);
vi.mock(
  "@/features/interview-report/server/repositories/interview-report-repository",
  () => ({ updateReportPublicSetting: vi.fn() })
);
vi.mock("@/features/chat/server/utils/supabase-server", () => ({
  getChatSupabaseUser,
}));
vi.mock("@/features/chat/server/services/system-cost-guard", () => ({
  checkSystemDailyCostLimit: vi.fn(),
  checkSystemMonthlyCostLimit: vi.fn(),
}));
vi.mock("@/lib/telemetry/register", () => ({
  registerNodeTelemetry: vi.fn(),
}));

function postRequest(body: unknown): Request {
  return new Request("http://localhost/api", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

describe("AI機能を無効にしたときのAPI", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    features.aiChat = false;
    features.aiInterview = false;
  });

  it("aiChat が false なら /api/chat は 404 を返し、チャット処理を呼ばない", async () => {
    const { POST } = await import("./chat/route");
    const res = await POST(postRequest({ messages: [] }));
    expect(res.status).toBe(404);
    expect(getChatSupabaseUser).not.toHaveBeenCalled();
    expect(handleChatRequest).not.toHaveBeenCalled();
  });

  it("aiInterview が false なら /api/interview/chat は 404 を返し、インタビュー処理を呼ばない", async () => {
    const { POST } = await import("./interview/chat/route");
    const res = await POST(postRequest({ messages: [], billId: "b1" }));
    expect(res.status).toBe(404);
    expect(getChatSupabaseUser).not.toHaveBeenCalled();
    expect(handleInterviewChatRequest).not.toHaveBeenCalled();
  });

  it("aiInterview が false なら /api/interview/complete は 404 を返し、完了処理を呼ばない", async () => {
    const { POST } = await import("./interview/complete/route");
    const res = await POST(postRequest({ sessionId: "s1", isPublic: false }));
    expect(res.status).toBe(404);
    expect(completeInterviewSession).not.toHaveBeenCalled();
  });

  it("aiChat が true ならガードを通り、匿名セッションの確認に進む", async () => {
    features.aiChat = true;
    getChatSupabaseUser.mockResolvedValue({
      data: { user: null },
      error: null,
    });
    const { POST } = await import("./chat/route");
    const res = await POST(postRequest({ messages: [] }));
    expect(res.status).toBe(401);
    expect(getChatSupabaseUser).toHaveBeenCalledTimes(1);
  });
});
