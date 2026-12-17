import type { Metadata } from "next";
import { siteConfig } from "@/config/site.config";
import { PhotoCreditsPage } from "@/features/photo-credits/server/components/photo-credits-page";

export const metadata: Metadata = {
  title: `議案の絵について | ${siteConfig.siteName}`,
  description: `${siteConfig.siteName}の議案のカードと議案のページに出している絵について`,
};

export default function Page() {
  return <PhotoCreditsPage />;
}
