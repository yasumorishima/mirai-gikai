import type { DifficultyLevelEnum } from "@/features/bill-difficulty/shared/types";
import { parseMarkdown } from "@/lib/markdown";
import { remountChildren } from "@/lib/markdown/remount-children";
import type { BillWithContent } from "../../../shared/types";
import { getResultLabel } from "../../../shared/utils/bill-result-label";
import { dropShownResult } from "../../../shared/utils/bill-sections";
import { DifficultyInfoCard } from "./difficulty-info-card";

interface BillContentProps {
  bill: BillWithContent;
  /** 今の詳しさ。変わったら本文を作り直す（中のスイッチは残す） */
  difficulty: DifficultyLevelEnum;
}

export async function BillContent({ bill, difficulty }: BillContentProps) {
  const markdownContent = bill.bill_content?.content;

  if (!markdownContent) {
    return null;
  }

  const content = remountChildren(
    await parseMarkdown(
      dropShownResult(markdownContent, bill.status, getResultLabel(bill))
    ),
    difficulty,
    DifficultyInfoCard
  );

  return (
    <div
      data-difficulty-content
      data-read-aloud
      className="
            markdown-content max-w-none text-base
            [word-break:keep-all] [overflow-wrap:anywhere]
            [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:mb-4
            [&_h2]:text-[1.375rem] [&_h2]:font-bold [&_h2]:mb-4
            [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:mb-2
            [&_p]:mb-4 [&_p]:leading-relaxed
            [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-4
            [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-4
            [&_li]:mb-4 [&_li:last-child]:mb-0
            [&_a]:!underline [&_a]:!underline-offset-[3px]
            [&_a:hover]:opacity-70
            [&_a.glossary-term-link]:!decoration-dotted [&_a.glossary-term-link]:decoration-2
            [&_a.glossary-back-link]:text-sm [&_a.glossary-back-link]:inline-block [&_a.glossary-back-link]:py-2 [&_a.glossary-back-link]:-my-2
            [&_:target]:bg-mirai-highlight [&_:target]:ring-4 [&_:target]:ring-mirai-highlight [&_:target]:rounded-sm
            [&_blockquote]:border-l-4 [&_blockquote]:border-gray-300
            [&_blockquote]:pl-4
            [&_pre]:bg-gray-100 [&_pre]:p-4 [&_pre]:rounded [&_pre]:overflow-x-auto
            [&_code]:bg-gray-100 [&_code]:px-1 [&_code]:rounded
            [&_section]:bg-white [&_section]:border [&_section]:border-mirai-panel [&_section]:px-4 [&_section]:py-5 md:[&_section]:py-8 [&_section]:rounded-md [&_section]:mb-7 md:[&_section]:mb-9
            [&_section>*:last-child]:mb-0
            [&_section:has(>iframe)]:p-0
            [&_iframe.youtube-embed]:w-full [&_iframe.youtube-embed]:aspect-video [&_iframe.youtube-embed]:mb-4
            [&_iframe.youtube-embed]:rounded-lg [&_iframe.youtube-embed]:shadow-md
            [&_table]:w-full [&_table]:border-collapse [&_table]:text-sm
            [&_th]:border [&_th]:border-gray-300 [&_th]:px-3 [&_th]:py-2 [&_th]:bg-gray-50 [&_th]:font-semibold [&_th]:text-left
            [&_td]:border [&_td]:border-gray-300 [&_td]:px-3 [&_td]:py-2
            [&_tr:nth-child(even)]:bg-gray-50
            print:[&_.table-wide_:is(th,td)]:p-1
          "
    >
      {content}
    </div>
  );
}
