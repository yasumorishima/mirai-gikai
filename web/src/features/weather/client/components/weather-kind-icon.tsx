import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSun,
  Sun,
} from "lucide-react";
import type { ComponentType, SVGProps } from "react";
import type { WeatherKind } from "../../shared/types/weather";

type IconProps = SVGProps<SVGSVGElement>;

const svgBase = {
  xmlns: "http://www.w3.org/2000/svg",
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

/** 雪＝雪だるま（雨の「雲としずく」と形で見分けられるように。lucide と同じ線の太さ） */
function Snowman(props: IconProps) {
  return (
    <svg aria-hidden="true" {...svgBase} {...props}>
      <circle cx="12" cy="7" r="3.5" />
      <circle cx="12" cy="16" r="5.5" />
      <path d="M10.4 6.5h.01M13.6 6.5h.01" />
      <path d="M6.8 13.5 3.5 11M17.2 13.5l3.3-2.5" />
    </svg>
  );
}

/** みぞれ＝小さめの雪だるま＋雨のしずく */
function SnowmanRain(props: IconProps) {
  return (
    <svg aria-hidden="true" {...svgBase} {...props}>
      <circle cx="9" cy="7.5" r="3" />
      <circle cx="9" cy="15.5" r="4.5" />
      <path d="M7.6 7h.01M10.4 7h.01" />
      <path d="M5.2 13.2 2.5 11.5M12.8 13.2l2-1.3" />
      <path d="M18 4v3M21.5 6v3M18 12v3M21.5 14v3" />
    </svg>
  );
}

const ICONS: Record<WeatherKind, ComponentType<IconProps>> = {
  sunny: Sun,
  "partly-cloudy": CloudSun,
  cloudy: Cloud,
  fog: CloudFog,
  drizzle: CloudDrizzle,
  rain: CloudRain,
  sleet: SnowmanRain,
  snow: Snowman,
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
