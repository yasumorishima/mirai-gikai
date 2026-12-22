import type { Metadata } from "next";
import { siteConfig } from "@/config/site.config";
import { LanguagesPage } from "@/features/languages/server/components/languages-page";
import { LANGUAGES_DESCRIPTION } from "@/features/languages/shared/language-guides";

export const metadata: Metadata = {
  title: `English・中文・한국어・やさしい日本語 | ${siteConfig.siteName}`,
  description: LANGUAGES_DESCRIPTION,
};

export default function Page() {
  return <LanguagesPage />;
}
