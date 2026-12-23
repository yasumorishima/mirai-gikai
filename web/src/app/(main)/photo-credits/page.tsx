import type { Metadata } from "next";
import { siteConfig } from "@/config/site.config";
import { PhotoCreditsPage } from "@/features/photo-credits/server/components/photo-credits-page";
import { routes } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo/page-metadata";

export const metadata: Metadata = pageMetadata({
  title: "議案の絵について",
  description: `${siteConfig.siteName}の議案のカードと議案のページに出している絵について`,
  path: routes.photoCredits(),
});

export default function Page() {
  return <PhotoCreditsPage />;
}
