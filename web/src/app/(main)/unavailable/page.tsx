import type { Metadata, Route } from "next";
import Image from "next/image";
import { Container } from "@/components/layouts/container";
import Link from "@/components/link";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site.config";
import { isUuid } from "@/features/bills/shared/utils/is-uuid";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";

// ためずに、開くたびに作る（条件や今日の日付で中身が変わる）
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `この機能はご利用いただけません | ${siteConfig.siteName}`,
  robots: { index: false },
};

interface FeatureUnavailablePageProps {
  searchParams: Promise<{ bill?: string }>;
}

/**
 * このサイトで提供していない機能（AI インタビュー・意見の公開）のページを開いたときの案内。
 * middleware が /bills/<id>/interview・/opinions・/report/… をここへ書き換える（URL はそのまま）。
 */
export default async function FeatureUnavailablePage({
  searchParams,
}: FeatureUnavailablePageProps) {
  const { bill } = await searchParams;
  const billId = bill && isUuid(bill) ? bill : null;

  return (
    <Container className="pt-40 pb-16 md:pt-12">
      <div className="mx-auto flex max-w-xl flex-col items-center gap-8 text-center">
        <Image
          src="/images/readingbook_woman_green.png"
          alt=""
          width={180}
          height={191}
          priority
        />
        <div className="flex flex-col gap-4">
          <h1 className="text-[1.375rem] font-bold leading-[1.48] text-black">
            <Phrased text="この機能は、このサイトではご利用いただけません" />
          </h1>
          <p className="text-sm leading-relaxed text-mirai-text">
            <Phrased
              text={`${siteConfig.siteName}では、AI による聞き取り（インタビュー）と、そこで集まった意見の公開は行っていません。`}
            />
          </p>
          <p className="text-sm leading-relaxed text-mirai-text">
            <Phrased text="議案の中身は、それぞれの議案のページで読めます。「説明をもっと詳しく」をオンにすると、くわしい説明に切り替わります。" />
          </p>
        </div>
        <div className="flex flex-col items-center gap-3">
          {billId && (
            <Button
              asChild
              size="lg"
              className="h-12 w-[240px] rounded-full text-base font-bold"
            >
              <Link href={routes.billDetail(billId) as Route}>
                議案のページに戻る
              </Link>
            </Button>
          )}
          <Button
            asChild
            variant="outline"
            size="lg"
            className="h-12 w-[240px] rounded-full text-base font-bold"
          >
            <Link href={routes.home()}>トップページへ</Link>
          </Button>
        </div>
      </div>
    </Container>
  );
}
