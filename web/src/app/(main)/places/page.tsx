import type { Metadata } from "next";
import { Container } from "@/components/layouts/container";
import { siteConfig } from "@/config/site.config";
import { PlaceList } from "@/features/places/server/components/place-list";
import { routes } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo/page-metadata";

export const metadata: Metadata = pageMetadata({
  title: "立体で見る市の建物と工事",
  description: `${siteConfig.councilName}で決めた工事や契約の学校・ホール・橋などを、まわりの建物ごと、立体の絵で見られます。`,
  path: routes.places(),
});

export default function Page() {
  return (
    // 上は固定ヘッダーの高さぶん空ける（スマホは 2 行）
    <Container className="pt-40 pb-8 md:pt-12">
      <PlaceList />
    </Container>
  );
}
