import type { Metadata } from "next";
import { Container } from "@/components/layouts/container";
import { City3d } from "@/features/places/server/components/city-3d";
import { routes } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo/page-metadata";

// ためずに、開くたびに作る（条件や今日の日付で中身が変わる）
export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({
  title: "横浜市の全体を立体で見る",
  description:
    "横浜市の土地と86万を超える建物を、立体の地図で見られます。区や、市会で決めた工事の場所へも行けます。",
  path: routes.city3d(),
});

export default function Page() {
  return (
    // 上は固定ヘッダーの高さぶん空ける（スマホは 2 行）
    <Container className="pt-40 pb-8 md:pt-12">
      <City3d />
    </Container>
  );
}
