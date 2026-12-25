import {
  BookOpenText,
  CalendarDays,
  ChartBarBig,
  ChartNoAxesColumn,
  type LucideIcon,
  Route as RouteIcon,
  Scale,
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
export const THEMES_PAGE: LookPage = {
  href: routes.themes(),
  label: "テーマの移り変わり",
  gist: "年ごとの議案の数",
  icon: ChartNoAxesColumn,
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
  GUIDE_PAGE,
  THEMES_PAGE,
  SESSIONS_PAGE,
  SPLIT_PAGE,
  WORDS_PAGE,
];
