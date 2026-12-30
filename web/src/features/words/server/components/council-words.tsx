import { ArrowDownAZ, ArrowRight, BookOpenText, Search } from "lucide-react";
import type { Route } from "next";
import { FoldGroup } from "@/components/fold-group";
import { FOLD_SUMMARY_GIST_CLASS, FoldMark } from "@/components/fold-mark";
import { FoldMemory } from "@/components/fold-memory";
import { IconLabel } from "@/components/icon-label";
import { PageBody } from "@/components/layouts/page-body";
import Link from "@/components/link";
import { PRESS_CLASS } from "@/components/press-style";
import { PageShare } from "@/features/bills/server/components/share/page-share";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import { crawlRel } from "@/lib/seo/crawl-rules";
import {
  COUNCIL_WORD_GROUPS,
  type CouncilWord,
} from "../../shared/data/council-words";
import {
  councilWordAnchor,
  wordsByKana,
  wordsGist,
} from "../../shared/utils/find-council-word";

/** 「市会のことば」のページの中身。種類ごとに畳んで並べる */
export function CouncilWords() {
  return (
    <PageBody
      end={
        <PageShare message="市会のことば（短い説明）" path={routes.words()} />
      }
    >
      <div className="flex flex-col gap-6">
        <FoldMemory />
        <div className="flex flex-col gap-3">
          <h1 className="text-2xl font-bold">市会のことば</h1>
          <p className="leading-relaxed">
            <Phrased text="議案によく出てくる言葉を、短く説明しています。" />
          </p>
        </div>
        <KanaIndex />
        <FoldGroup>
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
        </FoldGroup>
        <p className="text-sm leading-relaxed text-mirai-text">
          <Phrased text="議案によって意味が少し違うことがあります。それぞれの議案のページの「ことばの説明」も見てください。" />
        </p>
      </div>
    </PageBody>
  );
}

const KANA_INDEX_ID = "words-kana";

/** 五十音の索引。押すと、下の種類の折りたたみが開いてその言葉へ移る */
function KanaIndex() {
  return (
    <details
      id={KANA_INDEX_ID}
      className="rounded-2xl border border-mirai-panel bg-white print:hidden"
    >
      <summary className={FOLD_SUMMARY_GIST_CLASS}>
        <h2 className="text-lg font-bold">
          <IconLabel icon={ArrowDownAZ}>五十音から探す</IconLabel>
        </h2>
        <span className="row-span-2">
          <FoldMark />
        </span>
        <span className="text-sm text-mirai-text">
          <Phrased text="言葉を押すと、その説明へ移ります" />
        </span>
      </summary>
      <div className="flex flex-col gap-4 px-4 pb-4">
        {wordsByKana().map(({ row, words }) => (
          <section key={row} aria-label={row}>
            <h3 className="mb-2 text-sm font-bold">{row}</h3>
            <div role="list" className="flex flex-wrap gap-2">
              {words.map((word) => (
                <div role="listitem" key={word.word}>
                  <a
                    href={`#${councilWordAnchor(word)}`}
                    className={`flex min-h-11 items-center rounded-full px-4 py-1.5 text-sm font-bold ${PRESS_CLASS}`}
                  >
                    <span className="min-w-0 [overflow-wrap:anywhere]">
                      {word.word}
                    </span>
                  </a>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </details>
  );
}

function WordItem({
  word: entry,
  searchable,
}: {
  word: CouncilWord;
  searchable: boolean;
}) {
  const { word, kana, text } = entry;
  return (
    <section
      id={councilWordAnchor(entry)}
      tabIndex={-1}
      className="outline-hidden target:outline-2 target:outline-offset-4 target:outline-primary-accent rounded-sm break-inside-avoid border-t border-mirai-border py-3"
    >
      <h3 className="font-bold">
        <Phrased text={word} />
        {kana && (
          <span className="ml-1 inline-block text-sm font-normal text-mirai-text-secondary [overflow-wrap:anywhere]">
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
          rel={crawlRel(routes.searchByWord(word))}
          className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-primary-accent underline underline-offset-4 print:hidden"
        >
          <Search className="size-4 shrink-0" aria-hidden />
          <span className="min-w-0 [overflow-wrap:anywhere]">
            「{word}」の議案を探す
          </span>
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
