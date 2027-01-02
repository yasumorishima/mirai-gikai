"use client";

import { Box, Pointer } from "lucide-react";
import { useSearchParams } from "next/navigation";
import {
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "@/components/link";
import { PRESS_CLASS } from "@/components/press-style";
import { Button } from "@/components/ui/button";
import {
  placeWardLabels,
  wardAtPoint,
  wardLabelSize,
} from "@/features/bills/shared/utils/ward-map-3d";
import { CITY_MAP_ANCHOR, PLACE_PARAM, routes, WARD_PARAM } from "@/lib/routes";
import { TIMING_LABELS } from "../../shared/components/timing-mark";
import { type CityMap, isOnTop } from "../../shared/utils/city-map";
import { clearOfPins } from "../../shared/utils/clear-of-pins";
import { TIMINGS, type Timing } from "../../shared/utils/place-timing";
import { TimingFilter } from "./timing-filter";

/** 区の名前の字から、この距離までを押したら、その区とみなす（px。別の区の形の上／海など） */
const LABEL_REACH = { shape: 7, outside: 28 };

export type CityMapPlace = {
  id: string;
  ward: string;
  label: string;
  pin: { x: number; y: number };
  timing: Timing;
  card: ReactNode;
};

/**
 * 横浜市全体の地図。区を押すと、その区の場所が地図のすぐ下に並ぶ。
 * 議案のページの絵から来たとき（?place=）は、その場所に札を付けて開く。
 */
export function CityMapView({
  map,
  wards,
  places,
}: {
  map: CityMap;
  wards: readonly string[];
  places: readonly CityMapPlace[];
}) {
  // 選んだ区は URL に残す（議案を見て「戻る」を押しても、同じ区が開いているように）
  const params = useSearchParams();
  const origin = places.find((p) => p.id === params.get(PLACE_PARAM));
  const ward = wards.find((w) => w === params.get(WARD_PARAM)) ?? origin?.ward;
  /** この分け方の場所だけを出す（無しは全部） */
  const [only, setOnly] = useState<Timing>();
  const [announcement, setAnnouncement] = useState("");
  const [frameSize, setFrameSize] = useState<{ width: number; rem: number }>();
  const frameRef = useRef<HTMLDivElement>(null);

  // 絵から来たとき、どこに札が付いたかを読み上げにも伝える
  const arrived = origin && `${origin.ward}の${origin.label}に印を付けました`;
  useEffect(() => {
    if (arrived) setAnnouncement(arrived);
  }, [arrived]);

  // 欄の幅と「文字を大きく」に合わせて、地図の上の字の大きさを決める
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const observer = new ResizeObserver(() => {
      if (frame.clientWidth === 0) return;
      const rem = getComputedStyle(document.documentElement).fontSize;
      setFrameSize({ width: frame.clientWidth, rem: Number.parseFloat(rem) });
    });
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  const { viewBox, ground } = map;
  // しぼっても、絵から来た場所は残す
  const visible = places.filter(
    (p) => !only || p.timing === only || p === origin
  );
  const inWard = (name: string) => visible.filter((p) => p.ward === name);
  const counts = Object.fromEntries(wards.map((w) => [w, inWard(w).length]));
  const labelSize = wardLabelSize(viewBox, frameSize?.width, frameSize?.rem);
  // 名前だけを描く（件数は、下の選ぶ欄と見出しに出す）
  // 狭い画面で字を大きくしたときは、印が区の名前を隠すほど混むので、印を小さくし、名前を印の上に描く
  const crowded = labelSize > Math.max(viewBox.width, viewBox.height) * 0.055;
  const pinSize = labelSize * (crowded ? 0.22 : 0.3);
  const labels = useMemo(
    () =>
      clearOfPins(
        placeWardLabels(map.blocks, {}, labelSize).map(
          ({ ward, name, x, y }) => ({ ward, name, x, y })
        ),
        places.map((p) => p.pin),
        labelSize,
        labelSize * 0.45,
        (label, middle) =>
          map.blocks.some(
            (b) => b.ward === label.ward && isOnTop(middle, b.top)
          )
      ),
    [map, places, labelSize]
  );
  const marked = origin?.ward === ward ? origin : undefined;
  // 来た場所を先に並べる
  const shown = ward
    ? [
        ...inWard(ward).filter((p) => p === marked),
        ...inWard(ward).filter((p) => p !== marked),
      ]
    : [];

  const select = (name: string | undefined) => {
    // 画面から読んだ名前はそのまま使わず、18 区の中にあるものだけを受け付ける
    const next = wards.find((w) => w === name);
    if (!next) return;
    const query = new URLSearchParams(params);
    query.set(WARD_PARAM, next);
    window.history.replaceState(null, "", `?${query}`);
    setAnnouncement(`${next}、${counts[next]}か所`);
  };

  /** 色の説明を押したら、地図と一覧をその場所だけにする。もう一度押すと全部に戻す */
  const pickTiming = (timing: Timing) => {
    const next = only === timing ? undefined : timing;
    setOnly(next);
    // 押した結果が見えるように、地図が切れていたら画面に入れる
    frameRef.current?.scrollIntoView({ block: "nearest" });
    const label = TIMINGS.find((t) => t.timing === next)?.label;
    const left = places.filter((p) => p.timing === next);
    const inThisWard = ward
      ? `。${ward}は${left.filter((p) => p.ward === ward).length}か所`
      : "";
    setAnnouncement(
      label
        ? `${label}${left.length}か所にしぼりました${inThisWard}`
        : `${places.length}か所を全部出しました`
    );
  };

  const onMapClick = (e: MouseEvent<SVGSVGElement>) => {
    const matrix = e.currentTarget.getScreenCTM();
    if (!matrix) return;
    const under =
      e.target instanceof Element
        ? e.target.closest<SVGElement>("[data-ward]")?.dataset.ward
        : undefined;
    const at = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      matrix.inverse()
    );
    // 印を押したら、となりの区の字に重なっていても、その印の区
    const pinned = visible.find(
      ({ pin }) => Math.hypot(pin.x - at.x, pin.y - at.y) < pinSize * 1.2
    );
    select(
      pinned?.ward ??
        wardAtPoint(labels, labelSize, at, under, {
          shape: LABEL_REACH.shape / matrix.a,
          outside: LABEL_REACH.outside / matrix.a,
        })
    );
  };

  const names = (
    <g key="names">
      {labels.map((label) => (
        <text
          key={label.ward}
          x={label.x}
          y={label.y}
          textAnchor="middle"
          className="ward-label font-bold"
          fontSize={labelSize}
          strokeWidth={labelSize * 0.24}
        >
          {label.name}
        </text>
      ))}
    </g>
  );
  const pins = (
    <g key="pins">
      {visible.map(({ id, pin, timing }) => {
        const size = id === marked?.id ? pinSize * 1.8 : pinSize;
        return (
          <rect
            key={id}
            x={pin.x - size}
            y={pin.y - size}
            width={size * 2}
            height={size * 2}
            rx={timing === "past" ? size : size * 0.2}
            transform={
              timing === "ahead" ? `rotate(45 ${pin.x} ${pin.y})` : undefined
            }
            className="city-map-pin"
            style={{ fill: `var(--mirai-pin-${timing})` }}
            strokeWidth={pinSize * 0.45}
          />
        );
      })}
    </g>
  );

  return (
    <section
      id={CITY_MAP_ANCHOR}
      aria-labelledby="city-map-heading"
      className="flex flex-col gap-3 rounded-2xl border border-mirai-panel bg-white p-4 print:hidden"
    >
      <h2 id="city-map-heading" className="text-lg font-bold">
        地図で、区から選ぶ
      </h2>
      <p className="text-base">
        色の付いた印が、立体で見られる{places.length}か所です。
      </p>
      <p className="noscript:hidden flex items-center justify-center gap-2 rounded-2xl bg-mirai-surface-grouped px-4 py-3 text-base font-bold big-text:flex-col">
        <Pointer className="size-6 shrink-0 text-primary-accent" aria-hidden />
        <span className="min-w-0 big-text:[overflow-wrap:anywhere]">
          <span className="inline-block">地図の、見たい区を</span>
          <span className="inline-block">押してください</span>
        </span>
      </p>
      <div ref={frameRef} className="relative mx-auto w-full max-w-[34rem]">
        {/* biome-ignore lint/a11y/useKeyWithClickEvents: キーボードと読み上げでは、下の「区の名前で選ぶ」を使う（地図は 1 枚の絵として読む） */}
        <svg
          role="img"
          aria-label={`横浜市の18区を空から見た地図。立体で見られる${places.length}か所に印があります。区ごとの場所は、下の「区の名前で選ぶ」で出せます。`}
          viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.width} ${viewBox.height}`}
          className="h-auto w-full select-none"
          onClick={onMapClick}
        >
          <defs>
            <clipPath id="city-map-land">
              {map.blocks.map((block) => (
                <path key={block.ward} d={block.top} />
              ))}
            </clipPath>
          </defs>
          {map.blocks.map((block) => (
            <g
              key={block.ward}
              style={{ "--ward": "var(--mirai-place-around)" } as CSSProperties}
            >
              <path className="ward-block-light" d={block.sides.light} />
              <path className="ward-block-dark" d={block.sides.dark} />
            </g>
          ))}
          <image
            href="/places/city.webp"
            {...ground}
            preserveAspectRatio="none"
            clipPath="url(#city-map-land)"
            className="city-map-ground"
          />
          {map.blocks.map((block) => (
            <path
              key={block.ward}
              data-ward={block.ward}
              d={block.top}
              className={`city-map-ward ${block.ward === ward ? "city-map-ward-on" : ""}`}
            />
          ))}
          {crowded ? [pins, names] : [names, pins]}
        </svg>
        {marked && (
          <span
            key={marked.id}
            aria-hidden
            className={`pointer-events-none absolute -translate-x-1/2 -translate-y-[calc(100%+0.6rem)] whitespace-nowrap rounded-full px-3 py-1 text-sm font-bold text-primary-foreground ${TIMING_LABELS[marked.timing]}`}
            style={{
              // 端の場所でも、札が枠からはみ出さないように
              left: `clamp(4.5rem, ${((marked.pin.x - viewBox.x) / viewBox.width) * 100}%, calc(100% - 4.5rem))`,
              top: `${((marked.pin.y - viewBox.y) / viewBox.height) * 100}%`,
            }}
          >
            {marked.label}
          </span>
        )}
      </div>

      <TimingFilter places={places} only={only} onPick={pickTiming} />

      <div className="noscript:hidden flex flex-wrap items-center gap-x-3 gap-y-1">
        <label htmlFor="city-map-select" className="shrink-0 text-base">
          <span>区の名前で選ぶ</span>
        </label>
        <select
          id="city-map-select"
          value={ward ?? ""}
          onChange={(e) => select(e.target.value)}
          className="h-12 big-text:h-[3rem] min-w-0 flex-1 basis-44 rounded-2xl border border-input bg-white px-3 text-base"
        >
          <option value="" disabled>
            区をえらぶ
          </option>
          {wards.map((name) => (
            <option key={`${name}:${counts[name]}`} value={name}>
              {`${name}（${counts[name]}か所）`}
            </option>
          ))}
        </select>
      </div>

      {ward && (
        // 区やしぼり方を変えたら作り直す（ふりがなが付いた文字を React が書き換えないように）
        <div key={`${ward}:${only}`} className="flex flex-col gap-2">
          <h3 className="text-base font-bold">{`${ward}の${counts[ward]}か所${only ? "（しぼり込み中）" : ""}`}</h3>
          <Link
            href={routes.city3d({ ward })}
            className={`flex min-h-12 items-center justify-center gap-2 rounded-3xl px-4 py-2 text-base font-bold ${PRESS_CLASS}`}
          >
            <Box className="size-5 shrink-0 text-primary-accent" aria-hidden />
            <span className="min-w-0">
              <span className="inline-block">{`${ward}を`}</span>
              <span className="inline-block">立体で動かして見る</span>
            </span>
          </Link>
          {shown.length === 0 && only && (
            <div className="flex flex-col gap-2 rounded-2xl border border-mirai-panel p-3 text-base">
              <div>{`しぼり込みに合う場所は、${ward}にはありません。`}</div>
              <Button variant="outline" onClick={() => pickTiming(only)}>
                <span>全部の場所に戻す</span>
              </Button>
            </div>
          )}
          <div
            role={shown.length > 0 ? "list" : undefined}
            className="grid grid-cols-2 gap-2 md:grid-cols-3 large-font:max-[499px]:grid-cols-1 big-text:grid-cols-1 big-text:md:grid-cols-2"
          >
            {shown.map((place) => (
              <div role="listitem" key={place.id} className="flex">
                {place.card}
              </div>
            ))}
          </div>
        </div>
      )}
      <div role="status" className="sr-only">
        {announcement}
      </div>
    </section>
  );
}
