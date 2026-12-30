import "server-only";
import { siteConfig } from "@/config/site.config";
import { env } from "@/lib/env";
import { PageShareButton } from "../../../client/components/share/page-share-button";

/** 一覧や図のページの終わりの「このページを人に教える」 */
export function PageShare({
  message,
  path,
}: {
  /** 送る文。サイトの名前は後ろに付ける */
  message: string;
  /** 送るページ（/ から） */
  path: string;
}) {
  return (
    <PageShareButton
      shareMessage={`${message}｜${siteConfig.siteName}`}
      shareUrl={new URL(path, env.webUrl).toString()}
    />
  );
}
