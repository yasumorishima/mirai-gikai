import { ChevronRight, ExternalLink } from "lucide-react";
import { FOLD_SUMMARY_GIST_CLASS, FoldMark } from "@/components/fold-mark";
import { FoldMemory } from "@/components/fold-memory";
import { LegalPageLayout } from "@/components/layouts/legal-page-layout";
import Link from "@/components/link";
import { routes } from "@/lib/routes";
import {
  CITY_LANGUAGE_PAGE_URL,
  LANGUAGE_GUIDES,
  type LanguageGuide,
} from "../../shared/language-guides";
import { parseReadings } from "../../shared/parse-readings";

/** ふりがなの印を付けた文を描く（「ふりがな」のスイッチとは関係なく、いつも付ける） */
function WithReadings({ text }: { text: string }) {
  let offset = 0;
  return (
    <span>
      {parseReadings(text).map((part) => {
        const key = offset;
        offset += part.text.length;
        return part.reading ? (
          <ruby key={key}>
            {part.text}
            <rt data-manual-ruby="">{part.reading}</rt>
          </ruby>
        ) : (
          <span key={key}>{part.text}</span>
        );
      })}
    </span>
  );
}

function TextList({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-1.5 pl-5">
      {items.map((item) => (
        <li key={item}>
          <WithReadings text={item} />
        </li>
      ))}
    </ul>
  );
}

const linkClass =
  "flex min-h-11 items-center gap-2 font-bold text-primary-accent underline underline-offset-2";

function GuideSection({ guide }: { guide: LanguageGuide }) {
  return (
    // 案内そのものは、ブラウザの翻訳で訳し直さない
    <details
      id={guide.id}
      lang={guide.lang}
      translate="no"
      className="rounded-2xl border border-mirai-panel bg-white text-base leading-relaxed text-mirai-text [&:is([lang=ko],[lang=ja])]:[word-break:keep-all] [overflow-wrap:anywhere]"
    >
      <summary className={FOLD_SUMMARY_GIST_CLASS}>
        <h2 className="text-xl font-bold text-black">
          <WithReadings text={guide.name} />
        </h2>
        <span className="row-span-2">
          <FoldMark
            openLabel={<WithReadings text={guide.openLabel} />}
            closeLabel={<WithReadings text={guide.closeLabel} />}
          />
        </span>
        <span>
          <WithReadings text={guide.lead} />
        </span>
      </summary>
      <div className="space-y-4 px-5 pb-5">
        <TextList items={guide.about} />

        <h3 className="pt-2 text-lg font-bold text-black">
          <WithReadings text={guide.howToTitle} />
        </h3>
        <p>
          <WithReadings text={guide.howToLead} />
        </p>
        <TextList items={guide.steps} />

        <h3 className="pt-2 text-lg font-bold text-black">
          <WithReadings text={guide.cautionTitle} />
        </h3>
        <TextList items={guide.cautions} />

        <ul className="pt-2">
          <li>
            <Link href={routes.home()} className={linkClass}>
              <ChevronRight className="size-4 shrink-0" aria-hidden />
              <WithReadings text={guide.topLabel} />
            </Link>
          </li>
          <li>
            <Link href={routes.contact()} className={linkClass}>
              <ChevronRight className="size-4 shrink-0" aria-hidden />
              <WithReadings text={guide.contactLabel} />
            </Link>
          </li>
          <li>
            <a
              href={CITY_LANGUAGE_PAGE_URL}
              target="_blank"
              rel="noreferrer"
              className={linkClass}
            >
              <ExternalLink className="size-4 shrink-0" aria-hidden />
              <span>
                <WithReadings text={guide.cityLabel} />
                <span className="sr-only">
                  <WithReadings text={guide.newTabNote} />
                </span>
              </span>
            </a>
          </li>
        </ul>
      </div>
    </details>
  );
}

/** 日本語が読みにくい人への案内（英語・中国語・韓国語・やさしい日本語） */
export function LanguagesPage() {
  return (
    <LegalPageLayout
      title="いろいろな言葉での案内"
      description="このサイトの説明と、ブラウザの翻訳で読む方法を、英語・中国語・韓国語・やさしい日本語で書いています。"
      className="pt-40 md:pt-12"
    >
      <FoldMemory />
      <div className="space-y-4">
        {LANGUAGE_GUIDES.map((guide) => (
          <GuideSection key={guide.id} guide={guide} />
        ))}
      </div>
    </LegalPageLayout>
  );
}
