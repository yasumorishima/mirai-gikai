import { type NextRequest, NextResponse } from "next/server";
import { siteConfig } from "./config/site.config";
import {
  DIFFICULTY_COOKIE_NAME,
  DIFFICULTY_COOKIE_OPTIONS,
  DIFFICULTY_VIEW_COOKIE_NAME,
  type DifficultyLevelEnum,
  VALID_DIFFICULTY_LEVELS,
} from "./features/bill-difficulty/shared/types";
import {
  createUnauthorizedResponse,
  getBasicAuthConfig,
  isPageSpeedInsights,
  validateBasicAuth,
} from "./lib/basic-auth";
import { updateSupabaseSession } from "./lib/supabase/middleware";

// インタビュー機能（features.aiInterview）だけが使うページ。無効なら案内のページ（/unavailable）を出し、データベースも読ませない
const INTERVIEW_ONLY_PATH =
  /^\/(?:preview\/)?bills\/([^/]+)\/(?:interview|opinions)(?:\/|$)|^\/report(?:\/|$)/;

export async function proxy(request: NextRequest) {
  // /dev routes: 本番では404、開発ではauthスキップ
  if (request.nextUrl.pathname.startsWith("/dev")) {
    if (process.env.NODE_ENV !== "development") {
      return NextResponse.rewrite(new URL("/not-found", request.url));
    }
    return NextResponse.next();
  }

  const interviewOnly = INTERVIEW_ONLY_PATH.exec(request.nextUrl.pathname);
  if (!siteConfig.features.aiInterview && interviewOnly) {
    // URL はそのまま、中身だけ案内のページにする（議案のページに戻れるよう議案 ID を渡す）
    const url = new URL("/unavailable", request.url);
    if (interviewOnly[1]) url.searchParams.set("bill", interviewOnly[1]);
    return NextResponse.rewrite(url);
  }

  // Supabaseセッションをリフレッシュ（トークン期限切れ時に自動更新）
  const response = await updateSupabaseSession(request);

  // URLパラメータからdifficulty Cookieをセット
  _applyDifficultyCookie(request, response);

  const authConfig = getBasicAuthConfig();

  // Basic認証の設定がない場合はスキップ
  if (!authConfig) {
    return _toDetailPage(request, response);
  }

  // HTML ナビゲーションだけ認証（画像やJSON, css/js, fetch等は通す）
  if (!_isHtmlRequest(request)) return _toDetailPage(request, response);

  // PageSpeed Insightsからのアクセスは認証をスキップ
  if (isPageSpeedInsights(request)) {
    return _toDetailPage(request, response);
  }

  // Basic認証の検証
  if (validateBasicAuth(request, authConfig)) {
    return _toDetailPage(request, response);
  }

  return createUnauthorizedResponse();
}

/**
 * 有効な難易度レベルかチェック
 */
export function isValidDifficultyLevel(
  value: string | null
): value is DifficultyLevelEnum {
  if (!value) return false;
  return VALID_DIFFICULTY_LEVELS.includes(value as DifficultyLevelEnum);
}

/** 「詳しく」の人の議案ページは、別にためた詳しいページへ振り分ける（URL はそのまま） */
function _toDetailPage(request: NextRequest, response: NextResponse) {
  // 知らない値で送られたリンクでは、いま選んでいるほうのまま
  const asked = request.nextUrl.searchParams.get("difficulty");
  const level = isValidDifficultyLevel(asked)
    ? asked
    : (request.cookies.get(DIFFICULTY_COOKIE_NAME)?.value ?? null);
  // 前から「詳しく」の人の、画面のスイッチ用の写し
  if (
    isValidDifficultyLevel(level) &&
    request.cookies.get(DIFFICULTY_VIEW_COOKIE_NAME)?.value !== level
  ) {
    response.cookies.set(DIFFICULTY_VIEW_COOKIE_NAME, level, {
      ...DIFFICULTY_COOKIE_OPTIONS,
      httpOnly: false,
    });
  }
  if (level !== "hard" || !/^\/bills\/[^/]+$/.test(request.nextUrl.pathname)) {
    return response;
  }
  const url = request.nextUrl.clone();
  url.pathname += "/detail";
  const rewritten = NextResponse.rewrite(url);
  for (const c of response.cookies.getAll()) rewritten.cookies.set(c);
  return rewritten;
}

/**
 * URLパラメータからdifficultyを取得し、レスポンスのCookieにセット
 */
function _applyDifficultyCookie(
  request: NextRequest,
  response: NextResponse
): void {
  const { searchParams } = new URL(request.url);
  const difficulty = searchParams.get("difficulty");

  if (isValidDifficultyLevel(difficulty)) {
    response.cookies.set(
      DIFFICULTY_COOKIE_NAME,
      difficulty,
      DIFFICULTY_COOKIE_OPTIONS
    );
  }
}

export function isHtmlAcceptHeader(accept: string): boolean {
  return accept.includes("text/html");
}

function _isHtmlRequest(request: NextRequest) {
  const accept = request.headers.get("accept") || "";
  return isHtmlAcceptHeader(accept);
}

/**
 * proxy は、動くたびに計算時間を使う（ためたページを返すだけのときも）。
 * 仕事のある次のときだけ動かす。値は Next.js の決まりで、ここに文字のまま書く。
 * Basic 認証・AI チャット・AI インタビューを使うときは、全部のページで動かす必要がある
 * （次の設定では動かない。next.config.ts と proxy.test.ts が知らせる）
 */
export const config = {
  matcher: [
    // 「詳しく」を選んでいる人
    {
      // 静的なファイル（_next/static や画像など）を除いた、全部のページ
      source:
        "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
      has: [{ type: "cookie", key: "bill_difficulty_level", value: "hard" }],
    },
    // 詳しさを決めて送られたリンク
    {
      source:
        "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
      has: [{ type: "query", key: "difficulty" }],
    },
    // 本番では出さないページと、切ってある機能のページ
    "/dev/:path*",
    "/report/:path*",
    "/bills/:id/(interview|opinions)/:path*",
    "/preview/bills/:id/(interview|opinions)/:path*",
  ],
};
