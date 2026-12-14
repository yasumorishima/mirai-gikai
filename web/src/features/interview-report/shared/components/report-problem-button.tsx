import Image from "next/image";
import { EXTERNAL_LINKS } from "@/config/external-links";

export function ReportProblemButton() {
  // 報告フォームが未設定の場合は表示しない（本家フォームへの誤誘導を防ぐ）
  if (!EXTERNAL_LINKS.REPORT) {
    return null;
  }

  return (
    <a
      href={EXTERNAL_LINKS.REPORT}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center justify-center gap-1.5 py-2 text-base font-bold"
    >
      <Image
        src="/icons/report-error.svg"
        alt=""
        width={20}
        height={20}
        className="shrink-0"
      />
      このサイトの誤りを運営者に知らせる
    </a>
  );
}
