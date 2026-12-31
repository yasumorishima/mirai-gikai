import { ReportCompletePage } from "@/features/interview-report/server/components/report-complete-page";

// ためずに、開くたびに作る（条件や今日の日付で中身が変わる）
export const dynamic = "force-dynamic";

interface InterviewReportPageProps {
  params: Promise<{
    reportId: string;
  }>;
}

export default async function InterviewReportPage({
  params,
}: InterviewReportPageProps) {
  const { reportId } = await params;

  return <ReportCompletePage reportId={reportId} />;
}
