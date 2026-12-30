import { FileText, List } from "lucide-react";
import { ExternalButton } from "@/components/external-button";
import { IconLabel } from "@/components/icon-label";
import { Phrased } from "@/lib/phrase/phrased";
import type { BillSources } from "../../../shared/utils/bill-sources";

/** 説明のもとになった、市のサイトの資料へ進む欄 */
export function BillSourcesCard({
  sources: { pdfUrl, listUrl },
  noun,
  notes,
}: {
  sources: BillSources;
  /** 呼び方（請願なら「請願」） */
  noun: string;
  /** 説明を書くのに使った資料についての断り書き */
  notes: readonly string[];
}) {
  return (
    <section aria-labelledby="bill-sources">
      <h2 id="bill-sources" className="mb-2 text-[1.375rem] font-bold">
        <IconLabel icon={FileText}>もとの資料</IconLabel>
      </h2>
      <p className="mb-4 text-sm text-mirai-text">
        <Phrased
          text={
            pdfUrl
              ? "横浜市のサイトで、正式な文書を確かめられます。"
              : `横浜市のサイトの一覧に、この${noun}の本文へのリンクはありません。一覧で、題名と結果を確かめられます。`
          }
        />
      </p>
      {notes.map((note) => (
        <p
          // 「詳しく」で文が変わったら作り直す
          key={note}
          data-difficulty-content
          className="mb-4 text-sm text-mirai-text"
        >
          <Phrased text={note} />
        </p>
      ))}
      <div className="flex flex-col gap-3">
        {pdfUrl && (
          <ExternalButton
            href={pdfUrl}
            icon={FileText}
            label="議案の本文を見る（PDF）"
          />
        )}
        <ExternalButton
          href={listUrl}
          icon={List}
          label="この回の議案の一覧を見る"
        />
      </div>
    </section>
  );
}
