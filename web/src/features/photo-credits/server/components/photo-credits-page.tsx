import Image from "next/image";
import { Container } from "@/components/layouts/container";
import {
  LegalPageLayout,
  LegalParagraph,
  LegalSectionTitle,
} from "@/components/layouts/legal-page-layout";
import { NewTabNote } from "@/components/ui/new-tab-note";
import { siteConfig } from "@/config/site.config";
import {
  PHOTO_LICENSE,
  PHOTO_SOURCES,
  THEME_PHOTOS,
  type ThemePhoto,
} from "@/config/theme-photos";

const linkClass = "underline underline-offset-2";

type Photo = Extract<ThemePhoto, { kind: "photo" }>;
type Illustration = Extract<ThemePhoto, { kind: "illustration" }>;

/** 改変した旨の書き出し（区ごとの利用ルールの書き方に合わせる） */
const MODIFIED_NOTE: Record<Photo["source"], string> = {
  nishi: "この写真は、以下の写真を改変して利用しています。",
  midori: "この写真は以下の写真を改変して作成しています。",
};

const photos = THEME_PHOTOS.filter((p): p is Photo => p.kind === "photo");
const illustrations = THEME_PHOTOS.filter(
  (p): p is Illustration => p.kind === "illustration"
);

function ExternalLinkText({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={linkClass}
    >
      {children}
      <NewTabNote />
    </a>
  );
}

function Thumbnail({ image }: { image: ThemePhoto }) {
  return (
    <div className="relative h-32 w-full shrink-0 overflow-hidden rounded-lg sm:w-52">
      <Image
        src={image.src}
        alt={image.description}
        fill
        className="object-cover"
        sizes="(max-width: 640px) 100vw, 208px"
      />
    </div>
  );
}

/** テーマのイメージ写真の出典（CC BY 4.0 の表示と、加工した旨）と、自前の絵の説明 */
export function PhotoCreditsPage() {
  return (
    <LegalPageLayout
      title="写真と絵の出典"
      description="議案のカードと議案のページに出している、テーマのイメージ写真と絵の出典です。"
      className="pt-40 md:pt-12"
    >
      <Container className="space-y-10">
        <section className="space-y-4">
          <LegalParagraph>
            議案に写真が無いときは、その議案のテーマ（港・経済、交通など）のイメージ写真か絵を出しています。写真と絵は、議案の内容とは関係ありません。
          </LegalParagraph>
          <LegalParagraph>
            写真は、横浜市西区が公開している「
            <ExternalLinkText href={PHOTO_SOURCES.nishi.url}>
              {PHOTO_SOURCES.nishi.name}
            </ExternalLinkText>
            」と、横浜市緑区が公開している「
            <ExternalLinkText href={PHOTO_SOURCES.midori.url}>
              {PHOTO_SOURCES.midori.name}
            </ExternalLinkText>
            」の写真を、
            <ExternalLinkText href={PHOTO_LICENSE.url}>
              {PHOTO_LICENSE.name}
            </ExternalLinkText>
            のもとで使っています。{siteConfig.siteName}
            は個人が運営しているサイトで、横浜市が作ったり確かめたりしたものではありません。
          </LegalParagraph>
          <LegalParagraph>
            どの写真も、元の写真を切り抜き・縮小し、撮影の情報を消して使っています。
          </LegalParagraph>
        </section>

        <section className="space-y-4">
          <LegalSectionTitle>写真ごとの出典</LegalSectionTitle>
          <ul className="space-y-6">
            {photos.map((photo) => (
              <li key={photo.src} className="flex flex-col gap-2 sm:flex-row">
                <Thumbnail image={photo} />
                <div className="space-y-1 text-sm leading-relaxed">
                  <p className="font-bold">テーマ「{photo.theme}」</p>
                  <p>
                    {MODIFIED_NOTE[photo.source]}「
                    <ExternalLinkText href={photo.pageUrl}>
                      {photo.originalTitle}
                    </ExternalLinkText>
                    」（{photo.description}）、
                    {PHOTO_SOURCES[photo.source].name}、
                    <ExternalLinkText href={PHOTO_LICENSE.url}>
                      CC BY 4.0
                    </ExternalLinkText>
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-4">
          <LegalSectionTitle>このサイトで描いた絵</LegalSectionTitle>
          <LegalParagraph>
            写真のほかに、このサイトで描いた絵も出しています（1
            つのテーマに写真と絵を合わせて 3
            枚あり、議案ごとにどれかを出します）。トップの「本日は」の欄の港の景色の絵も、このサイトで描いたものです。
          </LegalParagraph>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {illustrations.map((image) => (
              <li key={image.src} className="space-y-1">
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg">
                  <Image
                    src={image.src}
                    alt={image.description}
                    fill
                    className="object-cover"
                    sizes="(max-width: 640px) 50vw, 208px"
                  />
                </div>
                <p className="text-xs leading-relaxed">
                  <span className="font-bold">{image.theme}</span>
                  <br />
                  {image.description}
                </p>
              </li>
            ))}
          </ul>
        </section>
      </Container>
    </LegalPageLayout>
  );
}
