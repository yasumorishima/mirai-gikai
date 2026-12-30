import { FileText } from "lucide-react";
import { IconLabel } from "@/components/icon-label";
import { NoteLink } from "@/components/top/note-card";
import { Phrased } from "@/lib/phrase/phrased";
import type { BillSources } from "../../../shared/utils/bill-sources";

export const BILL_SOURCES_ID = "bill-sources";

/** 説明のもとになった、市のサイトの資料へ進む所（「もっと知る」の箱の中の行） */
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
    <section aria-labelledby={BILL_SOURCES_ID} className="px-4 pt-4 pb-2">
      <h3 id={BILL_SOURCES_ID} className="text-lg font-bold">
        <IconLabel icon={FileText}>
          <Phrased text="もとの資料" />
        </IconLabel>
      </h3>
      {!pdfUrl && (
        <p className="mt-1 text-sm text-mirai-text">
          <Phrased
            text={`横浜市のサイトの一覧に、この${noun}の本文へのリンクはありません。一覧で、題名と結果を確かめられます。`}
          />
        </p>
      )}
      {notes.map((note) => (
        <p
          // 「詳しく」で文が変わったら作り直す
          key={note}
          data-difficulty-content
          className="mt-1 text-sm text-mirai-text"
        >
          <Phrased text={note} />
        </p>
      ))}
      {/* どちらも、横浜市のサイトを新しいタブで開く */}
      <div className="flex flex-wrap gap-x-5">
        {pdfUrl && <NoteLink href={pdfUrl}>議案の本文（PDF）</NoteLink>}
        <NoteLink href={listUrl}>この回の議案の一覧（市のサイト）</NoteLink>
      </div>
    </section>
  );
}
