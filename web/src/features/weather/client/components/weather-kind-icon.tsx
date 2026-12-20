import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  type LucideIcon,
  Sun,
} from "lucide-react";
import type { WeatherKind } from "../../shared/types/weather";

const ICONS: Record<WeatherKind, LucideIcon> = {
  sunny: Sun,
  "partly-cloudy": CloudSun,
  cloudy: Cloud,
  fog: CloudFog,
  drizzle: CloudDrizzle,
  rain: CloudRain,
  snow: CloudSnow,
  thunder: CloudLightning,
};

/** 天気の種類の絵（サーバーの帯と、押して切り替える日のカードの両方で使う） */
export function WeatherKindIcon({
  kind,
  className,
}: {
  kind: WeatherKind;
  className: string;
}) {
  const Icon = ICONS[kind];
  return <Icon className={`shrink-0 ${className}`} aria-hidden />;
}
