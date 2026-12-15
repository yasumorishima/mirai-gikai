import type { Metadata } from "next";
import { Container } from "@/components/layouts/container";
import { siteConfig } from "@/config/site.config";
import { CouncilSchedule } from "@/features/council-sessions/server/components/council-schedule";

export const metadata: Metadata = {
  title: `定例会の日程 | ${siteConfig.siteName}`,
  description: `${siteConfig.councilName}の今の定例会と次の定例会の、本会議の日付です。`,
};

export default function SchedulePage() {
  return (
    // 上は固定ヘッダーの高さぶん空ける（スマホは 2 行）
    <Container className="pt-40 pb-8 md:pt-12">
      <CouncilSchedule />
    </Container>
  );
}
