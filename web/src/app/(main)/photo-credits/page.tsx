import type { Metadata } from "next";
import { siteConfig } from "@/config/site.config";
import { PhotoCreditsPage } from "@/features/photo-credits/server/components/photo-credits-page";

export const metadata: Metadata = {
  title: `写真と絵の出典 | ${siteConfig.siteName}`,
  description: `${siteConfig.siteName}で使っている写真と絵の出典`,
};

export default function Page() {
  return <PhotoCreditsPage />;
}
