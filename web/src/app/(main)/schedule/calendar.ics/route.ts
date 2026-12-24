import type { NextRequest } from "next/server";
import { siteConfig } from "@/config/site.config";
import { getUpcomingSessions } from "@/features/council-sessions/server/loaders/get-council-schedule";
import { buildScheduleView } from "@/features/council-sessions/shared/utils/council-schedule";
import {
  buildPlenaryCalendar,
  hasComingDays,
} from "@/features/council-sessions/shared/utils/plenary-calendar";
import { todayInJapan } from "@/features/council-sessions/shared/utils/session-period";
import { env } from "@/lib/env";
import { routes } from "@/lib/routes";

/** ?session= の回の、これからの本会議の日をカレンダーのファイルで返す */
export async function GET(request: NextRequest) {
  const slug = request.nextUrl.searchParams.get("session");
  const session = buildScheduleView(
    await getUpcomingSessions(),
    todayInJapan()
  ).find((s) => s.slug === slug);
  if (!session || !hasComingDays(session)) {
    // 前に見たページから押したときなど。日程のページで今の予定を見てもらう
    const path = session
      ? routes.scheduleOfSession(session.slug)
      : routes.schedule();
    return Response.redirect(new URL(path, env.webUrl), 307);
  }
  return new Response(
    buildPlenaryCalendar({
      session,
      siteName: siteConfig.siteName,
      councilName: siteConfig.councilName,
      scheduleUrl: new URL(routes.schedule(), env.webUrl).href,
      now: new Date(),
    }),
    {
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        // attachment だと、保存するだけでカレンダーに渡さない端末がある
        "Content-Disposition": `inline; filename="yokohama-${session.slug}.ics"`,
        "Cache-Control": "no-store",
      },
    }
  );
}
