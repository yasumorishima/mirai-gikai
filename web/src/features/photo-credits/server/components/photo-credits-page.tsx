import Image from "next/image";
import { Container } from "@/components/layouts/container";
import {
  LegalPageLayout,
  LegalParagraph,
  LegalSectionTitle,
} from "@/components/layouts/legal-page-layout";
import { siteConfig } from "@/config/site.config";
import { THEME_PHOTO_SOURCE, THEME_PHOTOS } from "@/config/theme-photos";

const linkClass = "underline underline-offset-2";

/** テーマのイメージ写真の出典（CC BY 4.0 の表示と、加工した旨） */
export function PhotoCreditsPage() {
  return (
    <LegalPageLayout
      title="写真の出典"
      description="議案のカードと議案のページに出している、テーマのイメージ写真の出典です。"
      className="pt-40 md:pt-12"
    >
      <Container className="space-y-10">
        <section className="space-y-4">
          <LegalParagraph>
            議案に写真が無いときは、その議案のテーマ（港・経済、交通など）のイメージ写真を出しています。写真は議案の内容とは関係ありません。
          </LegalParagraph>
          <LegalParagraph>
            写真は、横浜市西区が公開している「
            <a
              href={THEME_PHOTO_SOURCE.url}
              target="_blank"
              rel="noopener noreferrer"
              className={linkClass}
            >
              {THEME_PHOTO_SOURCE.name}
            </a>
            」の写真を、
            <a
              href={THEME_PHOTO_SOURCE.licenseUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={linkClass}
            >
              {THEME_PHOTO_SOURCE.license}
            </a>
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
            {THEME_PHOTOS.map((photo) => (
              <li key={photo.src} className="flex flex-col gap-2 sm:flex-row">
                <div className="relative h-32 w-full shrink-0 overflow-hidden rounded-lg sm:w-52">
                  <Image
                    src={photo.src}
                    alt={photo.description}
                    fill
                    className="object-cover"
                    sizes="(max-width: 640px) 100vw, 208px"
                  />
                </div>
                <div className="space-y-1 text-sm leading-relaxed">
                  <p className="font-bold">テーマ「{photo.theme}」</p>
                  <p>
                    この写真は、以下の写真を改変して利用しています。「
                    <a
                      href={photo.pageUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={linkClass}
                    >
                      {photo.originalTitle}
                    </a>
                    」（{photo.description}）、
                    {THEME_PHOTO_SOURCE.name}、
                    <a
                      href={THEME_PHOTO_SOURCE.licenseUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={linkClass}
                    >
                      CC BY 4.0
                    </a>
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </Container>
    </LegalPageLayout>
  );
}
