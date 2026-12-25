import { ArrowRight, BookOpenText, Search } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { FOLD_SUMMARY_GIST_CLASS, FoldMark } from "@/components/fold-mark";
import { FoldMemory } from "@/components/fold-memory";
import { IconLabel } from "@/components/icon-label";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import {
  COUNCIL_WORD_GROUPS,
  type CouncilWord,
} from "../../shared/data/council-words";
import { wordsGist } from "../../shared/utils/find-council-word";

/** 「市会のことば」のページの中身。種類ごとに畳んで並べる */
export function CouncilWords() {
  return (
    <div className="flex flex-col gap-6">
      <FoldMemory />
      <div className="flex flex-col gap-3">
        <h1 className="text-2xl font-bold">市会のことば</h1>
        <p className="leading-relaxed">
          <Phrased text="議案によく出てくる言葉を、短く説明しています。" />
        </p>
      </div>
      <div className="flex flex-col gap-3">
        {COUNCIL_WORD_GROUPS.map((group) => (
          <details
            key={group.id}
            id={group.id}
            className="rounded-2xl border border-mirai-panel bg-white"
          >
            <summary className={FOLD_SUMMARY_GIST_CLASS}>
              <h2 className="text-lg font-bold">
                <Phrased text={group.label} />
              </h2>
              <span className="row-span-2">
                <FoldMark />
              </span>
              <span className="text-sm text-mirai-text">
                <Phrased text={wordsGist(group.words)} />
              </span>
            </summary>
            <div className="flex flex-col px-4 pb-2">
              {group.words.map((word) => (
                <WordItem
                  key={word.word}
                  word={word}
                  searchable={!group.noSearch}
                />
              ))}
            </div>
          </details>
        ))}
      </div>
      <p className="text-sm leading-relaxed text-mirai-text">
        <Phrased text="議案によって意味が少し違うことがあります。それぞれの議案のページの「ことばの説明」も見てください。" />
      </p>
    </div>
  );
}

function WordItem({
  word: { word, kana, text },
  searchable,
}: {
  word: CouncilWord;
  searchable: boolean;
}) {
  return (
    <section className="break-inside-avoid border-t border-mirai-border py-3">
      <h3 className="font-bold">
        <Phrased text={word} />
        {kana && (
          <span className="ml-1 inline-block text-sm font-normal text-mirai-text-secondary">
            （{kana}）
          </span>
        )}
      </h3>
      <p className="mt-1 leading-relaxed">
        <Phrased text={text} />
      </p>
      {searchable && (
        <Link
          href={routes.searchByWord(word) as Route}
          className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-primary-accent underline underline-offset-4 print:hidden"
        >
          <Search className="size-4 shrink-0" aria-hidden />
          <span>「{word}」の議案を探す</span>
        </Link>
      )}
    </section>
  );
}

/** 探した言葉の説明（探すページの結果の上に出す） */
export function SearchedWordNote({ word }: { word: CouncilWord }) {
  return (
    <section
      key={word.word}
      aria-labelledby="searched-word-heading"
      className="flex flex-col gap-1 rounded-2xl border border-mirai-panel bg-white px-4 pt-4 pb-1"
    >
      <h2 id="searched-word-heading" className="text-base font-bold">
        <IconLabel icon={BookOpenText}>「{word.word}」とは</IconLabel>
      </h2>
      <p className="leading-relaxed">
        <Phrased text={word.text} />
      </p>
      <Link
        href={routes.words()}
        className="inline-flex min-h-11 items-center gap-1 self-start text-sm font-bold text-primary-accent underline underline-offset-4"
      >
        <span>ほかの市会のことばを見る</span>
        <ArrowRight className="size-4 shrink-0" aria-hidden />
      </Link>
    </section>
  );
}
