import { Languages } from "lucide-react";
import Link from "@/components/link";
import { routes } from "@/lib/routes";
import { LANGUAGE_GUIDES } from "../../shared/language-guides";
import { parseReadings } from "../../shared/parse-readings";

/** トップのスマホの幅で、スイッチの右に置く短い入口（言葉ごとの案内は、開いた先で選ぶ） */
export function LanguagesLink() {
  return (
    <Link
      href={routes.languages()}
      // 言葉の名前は、ブラウザの翻訳で訳さず、ふりがなも付けない（lang の付いた所は対象から外れる）
      lang="en"
      translate="no"
      className="inline-flex min-h-11 items-center whitespace-nowrap big-text:whitespace-normal text-[0.8125rem] font-bold text-primary-accent underline underline-offset-4 print:hidden"
    >
      <span>
        English・
        <wbr />
        <span lang="zh-Hans">中文</span>・
        <wbr />
        <span lang="ko">한국어</span>
      </span>
    </Link>
  );
}

/**
 * トップの上のほうに出す、それぞれの言葉の案内への入口。
 * メニューの中だけだと、日本語が読めない人は気づけない。
 */
export function LanguageLinks() {
  return (
    <nav
      aria-label="Languages（いろいろな言葉での案内）"
      className="flex items-start gap-2 print:hidden"
    >
      <Languages
        className="mt-3 size-5 shrink-0 text-mirai-text-secondary"
        aria-hidden
      />
      <ul className="flex flex-wrap gap-x-3">
        {LANGUAGE_GUIDES.map((guide) => (
          // 言葉の名前は、ブラウザの翻訳で訳さない
          <li key={guide.id} lang={guide.lang} translate="no">
            <Link
              href={`${routes.languages()}#${guide.id}`}
              className="inline-flex min-h-11 items-center whitespace-nowrap text-sm font-bold text-primary-accent underline underline-offset-2"
            >
              <span>
                {parseReadings(guide.name)
                  .map((part) => part.text)
                  .join("")}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
