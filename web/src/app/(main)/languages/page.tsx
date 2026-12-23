import type { Metadata } from "next";
import { LanguagesPage } from "@/features/languages/server/components/languages-page";
import { LANGUAGES_DESCRIPTION } from "@/features/languages/shared/language-guides";
import { routes } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo/page-metadata";

export const metadata: Metadata = pageMetadata({
  title: "English・中文・한국어・やさしい日本語",
  description: LANGUAGES_DESCRIPTION,
  path: routes.languages(),
});

export default function Page() {
  return <LanguagesPage />;
}
