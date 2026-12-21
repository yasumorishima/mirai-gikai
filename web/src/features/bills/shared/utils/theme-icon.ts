import {
  Anchor,
  Baby,
  Building2,
  Bus,
  Construction,
  HeartPulse,
  JapaneseYen,
  type LucideIcon,
  ShieldCheck,
  Trees,
  Trophy,
} from "lucide-react";

/**
 * テーマ名（絵文字を除いた文字）ごとの線の絵。見出し・メニューの絵とそろえる。
 * データ（data/yokohama/tags.json）の絵文字は残し、画面ではこちらを描く
 * （絵文字は機種で見た目が変わり、読み上げで名前が読まれるため）。
 */
const THEME_ICONS: Record<string, LucideIcon> = {
  "子育て・教育": Baby,
  "福祉・医療": HeartPulse,
  "防災・防犯": ShieldCheck,
  "まちづくり・道路": Construction,
  交通: Bus,
  "環境・ごみ・公園": Trees,
  "港・経済": Anchor,
  "文化・スポーツ": Trophy,
  "予算・税・料金": JapaneseYen,
  "市役所・市会のしくみ": Building2,
};

/** テーマ名の線の絵。決めていないテーマは null（そのときは絵文字のまま出す） */
export function themeIcon(text: string): LucideIcon | null {
  return THEME_ICONS[text] ?? null;
}
