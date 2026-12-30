import type { Metadata } from "next";
import { PageBody } from "@/components/layouts/page-body";
import { siteConfig } from "@/config/site.config";
import { PageShare } from "@/features/bills/server/components/share/page-share";
import { CouncilGuide } from "@/features/council-sessions/server/components/council-guide";
import { routes } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo/page-metadata";

export const metadata: Metadata = pageMetadata({
  title: "議案が決まるまで",
  description: `${siteConfig.councilName}で、議案が出されてから決まるまでの流れを、絵で説明しています。`,
  path: routes.guide(),
});

export default function Page() {
  return (
    <PageBody
      end={
        <PageShare
          message="横浜市会で、議案が決まるまで"
          path={routes.guide()}
        />
      }
    >
      <CouncilGuide />
    </PageBody>
  );
}
