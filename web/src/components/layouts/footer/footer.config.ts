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
    label: "これから変わること",
    href: routes.upcomingChanges(),
  },
  {
    label: "1年の市会",
    href: routes.years(),
  },
  {
    label: "これまでの定例会",
    href: routes.sessions(),
  },
  {
    label: "テーマの移り変わり",
    href: routes.themes(),
  },
  {
    label: "区のまとめ",
    href: routes.wards(),
  },
  {
    label: "請願（市民のお願い）",
    href: routes.petitions(),
  },
  {
    label: "条例（市のきまり）",
    href: routes.ordinances(),
  },
  {
    label: "会派の賛否",
    href: routes.factions(),
  },
  {
    label: "市のお金",
    href: routes.money(),
  },
  {
    label: "市の工事",
    href: routes.works(),
  },
  {
    label: "市の施設",
    href: routes.facilities(),
  },
  {
    label: "議案が決まるまで",
    href: routes.guide(),
  },
  {
    label: "市会のことば",
    href: routes.words(),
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
