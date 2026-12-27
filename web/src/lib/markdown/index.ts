import { toJsxRuntime } from "hast-util-to-jsx-runtime";
import type { ReactElement } from "react";
import { Fragment } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { LongPressSection } from "@/features/bills/client/components/bill-detail/long-press-section";
import { TableScroll } from "@/features/bills/client/components/bill-detail/table-scroll";
import { DifficultyInfoCard } from "@/features/bills/server/components/bill-detail/difficulty-info-card";
import { WORDS_TO_EXPLAIN } from "@/features/words/shared/utils/find-council-word";
import { rehypeAmountBars } from "./rehype-amount-bars";
import { rehypeDropLeadingH1 } from "./rehype-drop-leading-h1";
import { rehypeEmbedYouTube } from "./rehype-embed-youtube";
import { rehypeExternalLinks } from "./rehype-external-links";
import { rehypeGlossaryLinks } from "./rehype-glossary-links";
import { rehypeInjectElement } from "./rehype-inject-element";
import { rehypePhraseBreaks } from "./rehype-phrase-breaks";
import { rehypeSectionIds } from "./rehype-section-ids";
import { rehypeTableScroll } from "./rehype-table-scroll";
import { rehypeWrapSections } from "./rehype-wrap-sections";
import { remarkFallbackBold } from "./remark-fallback-bold";

// rehypeSanitizeのスキーマをカスタマイズ
const sanitizeSchema = {
  ...defaultSchema,
  attributes: {
    ...defaultSchema.attributes,
    a: [...(defaultSchema.attributes?.a || []), "target", "rel"],
  },
  tagNames: [
    ...(defaultSchema.tagNames || []),
    // カスタム要素を許可
    "LongPressSection",
    "DifficultyInfoCard",
    // テーブル要素を許可
    "table",
    "thead",
    "tbody",
    "tr",
    "th",
    "td",
  ],
};

/**
 * MarkdownテキストをReact Elementに変換
 * @param markdown - Markdown形式のテキスト
 * @param options - オプション（currentLevel等）
 * @returns React Element（部分水和対応）
 */
export async function parseMarkdown(markdown: string): Promise<ReactElement> {
  // Markdown → mdast（remarkBreaksでソフト改行をbreak nodeに変換）
  const remarkProcessor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkBreaks)
    .use(remarkFallbackBold);
  const parsed = remarkProcessor.parse(markdown);
  const mdast = (await remarkProcessor.run(parsed)) as typeof parsed;

  // mdast → hast（rehypeプラグイン適用）
  const hast = await unified()
    .use(remarkRehype)
    // 題名はページの上の h1 で出すので、本文の先頭の同じ見出しは外す
    .use(rehypeDropLeadingH1)
    .use(rehypeWrapSections)
    .use(rehypeInjectElement, {
      injections: [
        {
          targetH2Index: 3,
          tagName: "LongPressSection",
        },
        {
          targetH2Index: -1,
          tagName: "DifficultyInfoCard",
        },
      ],
    })
    .use(rehypeSanitize, sanitizeSchema)
    .use(rehypeExternalLinks)
    .use(rehypeEmbedYouTube)
    // 「ことばの説明」の語を本文からリンクする（id を消されないよう sanitize の後）
    // 本文に出てくる市会の言葉で、説明の無いものも足す
    .use(rehypeGlossaryLinks, { extraWords: WORDS_TO_EXPLAIN })
    // 金額の並ぶ一覧に棒を付ける（class と style を消されないよう sanitize の後）
    .use(rehypeAmountBars)
    // 目次から移る先（id を消されないよう sanitize の後）
    .use(rehypeSectionIds)
    // 表を横に送れるようにする（class を消されないよう sanitize の後、
    // 数の途中に <wbr> が入らないよう文節に分ける前）
    .use(rehypeTableScroll)
    // <wbr> を消さないよう sanitize の後で文節に分ける
    .use(rehypePhraseBreaks)
    .run(mdast);

  // hast → React Element（部分水和）
  return toJsxRuntime(hast, {
    Fragment,
    jsx,
    jsxs,
    components: {
      LongPressSection, // Client Componentとして水和
      DifficultyInfoCard, // Client Componentとして水和
      TableScroll, // Client Componentとして水和
    },
  });
}
