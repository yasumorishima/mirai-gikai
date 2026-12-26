import {
  CalendarClock,
  CalendarDays,
  Earth,
  type LucideIcon,
  Search,
} from "lucide-react";
import type { Route } from "next";
import { routes } from "@/lib/routes";

export type MainLink = {
  href: Route;
  /** メニューの行の文字 */
  label: string;
  /** 幅の広い画面で、ヘッダーに並べるときの短い文字 */
  shortLabel: string;
  icon: LucideIcon;
  /** ヘッダーには、特に幅が広いときだけ並べる */
  wideOnly?: boolean;
};

/** メニューとヘッダーの両方に出す、主なページ */
export const MAIN_LINKS: readonly MainLink[] = [
  {
    href: routes.search(),
    label: "議案を言葉で探す",
    shortLabel: "議案を探す",
    icon: Search,
  },
  {
    href: routes.schedule(),
    label: "定例会の日程",
    shortLabel: "定例会の日程",
    icon: CalendarClock,
  },
  {
    href: routes.upcomingChanges(),
    label: "これから変わること",
    shortLabel: "これから変わること",
    icon: CalendarDays,
  },
  {
    href: routes.city3d(),
    label: "横浜市の全体を立体で見る",
    shortLabel: "立体の横浜市",
    icon: Earth,
    wideOnly: true,
  },
];
