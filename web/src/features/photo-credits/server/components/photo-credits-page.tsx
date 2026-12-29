import Image from "next/image";
import {
  LegalPageLayout,
  LegalParagraph,
  LegalSectionTitle,
} from "@/components/layouts/legal-page-layout";
import { BILL_KIND_IMAGES } from "@/config/bill-kind-images";
import { THEME_PHOTOS } from "@/config/theme-photos";
import { PlaceCredits } from "@/features/places/server/components/place-credits";
import { Phrased } from "@/lib/phrase/phrased";

type GalleryItem = { src: string; name: string; description: string };

const kindItems: GalleryItem[] = Object.values(BILL_KIND_IMAGES).map((k) => ({
  src: k.src,
  name: k.label,
  description: k.description,
}));

const themeItems: GalleryItem[] = THEME_PHOTOS.map((p) => ({
  src: p.src,
  name: p.theme,
  description: p.description,
}));

function Gallery({ items }: { items: GalleryItem[] }) {
  return (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
      {items.map((item) => (
        <li key={`${item.name}-${item.src}`} className="space-y-1">
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg">
            <Image
              src={item.src}
              // 下に同じ説明を書いているので、絵は読み上げで飛ばす
              alt=""
              fill
              className="mirai-line-art object-cover"
              sizes="(max-width: 640px) 50vw, 208px"
            />
          </div>
          <p className="text-xs leading-relaxed">
            <span className="font-bold">{item.name}</span>
            <br />
            <Phrased text={item.description} />
          </p>
        </li>
      ))}
    </ul>
  );
}

/** 議案のカードなどに出す絵と、立体の絵・地図の説明 */
export function PhotoCreditsPage() {
  return (
    <LegalPageLayout
      title="議案の絵について"
      description="議案のカードと議案のページに出している絵の説明です。"
      className="pt-40 md:pt-12"
    >
      <div className="space-y-10">
        <section className="space-y-4">
          <LegalParagraph>
            議案に写真が無いときは、議案の種類（予算・契約など）を表す絵を出しています。種類の絵が無い議案（条例など）は、その議案のテーマ（交通、福祉・医療など）のイメージの絵を出しています。
          </LegalParagraph>
          <LegalParagraph>
            これらの絵は、どれもこのサイトで描いたものです。トップの市会の開会・閉会を知らせる欄の港の景色の絵も、このサイトで描いたものです。
          </LegalParagraph>
        </section>

        <section className="space-y-4">
          <LegalSectionTitle>議案の種類の絵</LegalSectionTitle>
          <LegalParagraph>
            カードの絵に、種類の名前を添えています。
          </LegalParagraph>
          <Gallery items={kindItems} />
        </section>

        <section className="space-y-4">
          <LegalSectionTitle>テーマのイメージの絵</LegalSectionTitle>
          <LegalParagraph>
            議案の内容とは関係のないイメージです。カードの絵に「イメージ」と添えています。
          </LegalParagraph>
          <Gallery items={themeItems} />
        </section>

        <section className="space-y-4">
          <LegalSectionTitle>
            市の建物と工事の立体の絵・市全体の地図
          </LegalSectionTitle>
          <LegalParagraph>
            トップの大きな絵と、市の全体・議案のページ・一覧に出している立体の絵です。トップの絵は、「横浜市の全体を立体で見る」の絵に、議案の場所の印を付けたものです。
          </LegalParagraph>
          <PlaceCredits />
        </section>

        <section className="space-y-4">
          <LegalSectionTitle>区の立体地図</LegalSectionTitle>
          <LegalParagraph>
            区の形は、国土交通省の「国土数値情報（行政区域データ・2024年1月1日時点）」を、このサイトで加工して使っています（形を簡単にし、小さな島を省いています）。もとのデータは
            <a
              href="https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2024.html"
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              国土数値情報のページ
              <span className="sr-only">（新しいタブで開きます）</span>
            </a>
            、使ってよい条件は
            <a
              href="https://creativecommons.org/licenses/by/4.0/deed.ja"
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              CC BY 4.0
              <span className="sr-only">（新しいタブで開きます）</span>
            </a>
            です。
          </LegalParagraph>
        </section>
      </div>
    </LegalPageLayout>
  );
}
