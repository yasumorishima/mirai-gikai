import type { Metadata } from "next";
import { siteConfig } from "@/config/site.config";
import { PlaceList } from "@/features/places/server/components/place-list";
import { routes } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo/page-metadata";

// ためずに、開くたびに作る（条件や今日の日付で中身が変わる）
export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({
  title: "立体で見る市の建物と工事",
  description: `${siteConfig.councilName}で決めた工事や契約の学校・ホール・橋などを、まわりの建物ごと、立体の絵で見られます。`,
  path: routes.places(),
});

export default function Page() {
  return <PlaceList />;
}
