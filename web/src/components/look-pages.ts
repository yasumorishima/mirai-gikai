import {
  Bookmark,
  BookOpenText,
  Building2,
  CalendarCheck,
  CalendarDays,
  ChartBarBig,
  ChartNoAxesColumn,
  Coins,
  Hammer,
  HandHelping,
  type LucideIcon,
  MapPin,
  Route as RouteIcon,
  Scale,
  ScrollText,
  Vote,
} from "lucide-react";
import type { Route } from "next";
import { routes } from "@/lib/routes";

export type LookPage = {
  href: Route;
  label: string;
  /** 何が見られるか（トップのボタンに添える） */
  gist: string;
  icon: LucideIcon;
};

export const GUIDE_PAGE: LookPage = {
  href: routes.guide(),
  label: "議案が決まるまで",
  gist: "市会のしくみを絵で",
  icon: RouteIcon,
};
export const WORDS_PAGE: LookPage = {
  href: routes.words(),
  label: "市会のことば",
  gist: "よく出る言葉の説明",
  icon: BookOpenText,
};
export const SESSIONS_PAGE: LookPage = {
  href: routes.sessions(),
  label: "これまでの定例会",
  gist: "回ごとの議案の数",
  icon: ChartBarBig,
};
export const YEARS_PAGE: LookPage = {
  href: routes.years(),
  label: "1年の市会",
  gist: "その年のまとめ",
  icon: CalendarCheck,
};
export const THEMES_PAGE: LookPage = {
  href: routes.themes(),
  label: "テーマの移り変わり",
  gist: "年ごとの議案の数",
  icon: ChartNoAxesColumn,
};
export const MONEY_PAGE: LookPage = {
  href: routes.money(),
  label: "市のお金",
  gist: "何にいくら使うか",
  icon: Coins,
};
export const WORKS_PAGE: LookPage = {
  href: routes.works(),
  label: "市の工事",
  gist: "学校や道路をいつまでに",
  icon: Hammer,
};
export const FACILITIES_PAGE: LookPage = {
  href: routes.facilities(),
  label: "市の施設",
  gist: "どの団体にまかせるか",
  icon: Building2,
};
export const WARDS_PAGE: LookPage = {
  href: routes.wards(),
  label: "区のまとめ",
  gist: "議案・施設・工事",
  icon: MapPin,
};
export const PETITIONS_PAGE: LookPage = {
  href: routes.petitions(),
  label: "請願",
  gist: "市民のお願いと、その結果",
  icon: HandHelping,
};
export const ORDINANCES_PAGE: LookPage = {
  href: routes.ordinances(),
  label: "条例",
  gist: "市のきまりが変わった年",
  icon: ScrollText,
};
export const FACTIONS_PAGE: LookPage = {
  href: routes.factions(),
  label: "会派の賛否",
  gist: "どの会派が賛成・反対か",
  icon: Vote,
};
export const SAVED_PAGE: LookPage = {
  href: routes.savedBills(),
  label: "しおり",
  gist: "あとで読む・最近見た議案",
  icon: Bookmark,
};
const CHANGES_PAGE: LookPage = {
  href: routes.upcomingChanges(),
  label: "これから変わること",
  gist: "いつから始まるか",
  icon: CalendarDays,
};
const SPLIT_PAGE: LookPage = {
  href: routes.searchByKind("split") as Route,
  label: "賛否が分かれた議案",
  gist: "反対もあった採決",
  icon: Scale,
};

/** トップの「見て分かる市会」に並べる順 */
export const LOOK_PAGES: readonly LookPage[] = [
  CHANGES_PAGE,
  WARDS_PAGE,
  YEARS_PAGE,
  PETITIONS_PAGE,
  ORDINANCES_PAGE,
  FACTIONS_PAGE,
  MONEY_PAGE,
  WORKS_PAGE,
  FACILITIES_PAGE,
  GUIDE_PAGE,
  THEMES_PAGE,
  SESSIONS_PAGE,
  SPLIT_PAGE,
  WORDS_PAGE,
  SAVED_PAGE,
];
