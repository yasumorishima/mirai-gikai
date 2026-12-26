import { LOOK_GROUPS } from "@/components/look-pages";
import { isPlaceholderUrl } from "@/config/is-placeholder-url";
import { siteConfig } from "@/config/site.config";
import { routes } from "@/lib/routes";

export type FooterLink = {
  label: string;
  href: string;
  external?: boolean;
  /** ブラウザの翻訳で訳さない */
  untranslated?: boolean;
};

export type FooterPolicyLink = {
  label: string;
  href: string;
  external?: boolean;
};

/** 行き先のページ（トップ・メニューと同じ組と順） */
export const linkGroups = LOOK_GROUPS.map(({ heading, pages }) => ({
  heading,
  links: pages.map(({ href, label }): FooterLink => ({ href, label })),
}));

export const primaryLinks: FooterLink[] = [
  {
    // 英語の飾りは使わず、行き先を日本語で書く
    label: "トップページ",
    href: routes.home(),
  },
  {
    label: "議案を探す",
    href: routes.search(),
  },
  {
    label: "定例会の日程",
    href: routes.schedule(),
  },
  {
    // 日本語が読みにくい人が見つけられるように、その言葉で書く
    label: "English・中文・한국어",
    href: routes.languages(),
    untranslated: true,
  },
  ...(siteConfig.externalLinks.aboutNote
    ? [
        {
          label: `${siteConfig.siteName}とは`,
          href: siteConfig.externalLinks.aboutNote,
          external: true,
        },
      ]
    : []),
  ...(siteConfig.features.showTeamMiraiSection
    ? ([
        {
          label: "チームみらいについて",
          href: siteConfig.externalLinks.teamAbout,
          external: true,
        },
        {
          label: "寄附で応援する",
          href: siteConfig.externalLinks.donation,
          external: true,
        },
      ] as FooterLink[])
    : []),
];

export const policyLinks: FooterPolicyLink[] = [
  {
    label: "よくあるご質問",
    href: routes.faq(),
  },
  ...(siteConfig.operator.contactUrl === routes.contact()
    ? [{ label: "お問い合わせ", href: routes.contact() }]
    : []),
  {
    label: "利用規約",
    href: routes.terms(),
  },
  {
    label: "プライバシーポリシー",
    href: routes.privacy(),
  },
  {
    label: "議案の絵について",
    href: routes.photoCredits(),
  },
  /**
   * AGPL-3.0 第13条により、稼働中のバージョンのソースコード入手手段の提示が必要。
   * siteConfig.sourceCodeUrl が未設定、またはテンプレートのプレースホルダのままの場合は
   * 表示されない（＝ライセンス違反状態）ため、fork 時は必ず自身の公開リポジトリ URL を
   * 設定すること。
   *
   * プレースホルダを弾くのは、404 するリンクを出すと「提示済み」に見えて
   * 違反に気づけなくなるため。リンクが無いほうが未設定だと分かる。
   */
  ...(isPlaceholderUrl(siteConfig.sourceCodeUrl)
    ? []
    : [
        {
          label: "ソースコード（GitHub）",
          href: siteConfig.sourceCodeUrl,
          external: true,
        },
      ]),
];
