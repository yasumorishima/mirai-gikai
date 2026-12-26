import {
  Bookmark,
  BookOpenText,
  Box,
  Building2,
  CalendarCheck,
  CalendarDays,
  ChartBarBig,
  ChartNoAxesColumn,
  Coins,
  Earth,
  Hammer,
  HandHelping,
  House,
  Landmark,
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

const GUIDE_PAGE: LookPage = {
  href: routes.guide(),
  label: "議案が決まるまで",
  gist: "市会のしくみを絵で",
  icon: RouteIcon,
};
const WORDS_PAGE: LookPage = {
  href: routes.words(),
  label: "市会のことば",
  gist: "よく出る言葉の説明",
  icon: BookOpenText,
};
const SESSIONS_PAGE: LookPage = {
  href: routes.sessions(),
  label: "これまでの定例会",
  gist: "回ごとの議案の数",
  icon: ChartBarBig,
};
const YEARS_PAGE: LookPage = {
  href: routes.years(),
  label: "1年の市会",
  gist: "その年のまとめ",
  icon: CalendarCheck,
};
const THEMES_PAGE: LookPage = {
  href: routes.themes(),
  label: "テーマの移り変わり",
  gist: "年ごとの議案の数",
  icon: ChartNoAxesColumn,
};
const MONEY_PAGE: LookPage = {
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
const PLACES_PAGE: LookPage = {
  href: routes.places(),
  label: "立体で見る市の建物と工事",
  gist: "学校や橋とそのまわり",
  icon: Box,
};
const CITY_PAGE: LookPage = {
  href: routes.city3d(),
  label: "横浜市の全体を立体で見る",
  gist: "動かせる立体の地図",
  icon: Earth,
};
export const FACILITIES_PAGE: LookPage = {
  href: routes.facilities(),
  label: "市の施設",
  gist: "どの団体にまかせるか",
  icon: Building2,
};
const WARDS_PAGE: LookPage = {
  href: routes.wards(),
  label: "区のまとめ",
  gist: "議案・施設・工事",
  icon: MapPin,
};
const PETITIONS_PAGE: LookPage = {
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
const FACTIONS_PAGE: LookPage = {
  href: routes.factions(),
  label: "会派の賛否",
  gist: "どの会派が賛成・反対か",
  icon: Vote,
};
const SAVED_PAGE: LookPage = {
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

export type LookGroup = {
  /** トップの折りたたみの id（開け閉めを覚えておく） */
  id: string;
  heading: string;
  /** 閉じたままでも、何が見られるか分かる一言（トップ用） */
  gist: string;
  icon: LucideIcon;
  pages: readonly LookPage[];
};

/** 行き先のページを、知りたいことで分けたもの。トップ・メニュー・下の案内で同じ順に並べる */
export const LOOK_GROUPS: readonly LookGroup[] = [
  {
    id: "look-life",
    heading: "くらしと市の仕事",
    gist: "これから変わること、市のお金、工事",
    icon: House,
    pages: [
      CHANGES_PAGE,
      WARDS_PAGE,
      ORDINANCES_PAGE,
      MONEY_PAGE,
      WORKS_PAGE,
      FACILITIES_PAGE,
      CITY_PAGE,
      PLACES_PAGE,
    ],
  },
  {
    id: "look-bills",
    heading: "議案と賛否",
    gist: "請願と結果、会派ごとの賛成・反対",
    icon: Scale,
    pages: [PETITIONS_PAGE, FACTIONS_PAGE, SPLIT_PAGE, THEMES_PAGE, SAVED_PAGE],
  },
  {
    id: "look-council",
    heading: "市会を知る",
    gist: "決まるまでの流れ、言葉の意味",
    icon: Landmark,
    pages: [YEARS_PAGE, SESSIONS_PAGE, GUIDE_PAGE, WORDS_PAGE],
  },
];
