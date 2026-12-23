import { ChevronRight, ExternalLink } from "lucide-react";
import Link from "next/link";
import { Container } from "@/components/layouts/container";
import { LegalPageLayout } from "@/components/layouts/legal-page-layout";
import { PRESS_CLASS } from "@/components/press-style";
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
    <section
      id={guide.id}
      lang={guide.lang}
      translate="no"
      aria-labelledby={`${guide.id}-title`}
      className="scroll-mt-40 space-y-4 rounded-2xl border border-mirai-panel bg-white p-5 text-base leading-relaxed text-mirai-text md:scroll-mt-28 [&:is([lang=ko],[lang=ja])]:[word-break:keep-all] [overflow-wrap:anywhere]"
    >
      <h2 id={`${guide.id}-title`} className="text-xl font-bold text-black">
        <WithReadings text={guide.name} />
      </h2>
      <p className="font-bold">
        <WithReadings text={guide.lead} />
      </p>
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
    </section>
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
      <Container className="space-y-6 px-0">
        <nav aria-label="言葉を選ぶ">
          <ul className="flex flex-wrap gap-2">
            {LANGUAGE_GUIDES.map((guide) => (
              // lang は li に付ける（中の a に付けると、li ごとふりがなの対象になる）
              <li key={guide.id} lang={guide.lang} translate="no">
                <a
                  href={`#${guide.id}`}
                  className={`inline-flex min-h-11 items-center rounded-full px-4 font-bold ${PRESS_CLASS}`}
                >
                  <WithReadings text={guide.name} />
                </a>
              </li>
            ))}
          </ul>
        </nav>
        {LANGUAGE_GUIDES.map((guide) => (
          <GuideSection key={guide.id} guide={guide} />
        ))}
      </Container>
    </LegalPageLayout>
  );
}
