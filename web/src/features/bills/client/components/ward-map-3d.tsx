"use client";

import {
  ChevronRight,
  Map as MapIcon,
  RotateCcw,
  RotateCw,
} from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import {
  type CSSProperties,
  type PointerEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { IconLabel } from "@/components/icon-label";
import { Button } from "@/components/ui/button";
import { routes } from "@/lib/routes";
import wardShapes from "../../shared/data/ward-shapes.json";
import type { WardChip } from "../../shared/utils/bill-wards";
import {
  buildWardMap3d,
  easeOut,
  nextTurn,
  placeWardLabels,
  topWard,
  WARD_LEVELS,
  type WardShape,
  wardLabelSize,
} from "../../shared/utils/ward-map-3d";

const SHAPES = wardShapes as WardShape[];
/** ボタンを 1 回押して回す角度 */
const TURN_STEP = 45;
const TURN_MS = 500;
const RISE_MS = 1100;
/** 横へなぞったとき、1px で回す角度 */
const DRAG_DEGREES = 0.5;
/** これより動いたら、押したのではなく回したとみなす（px） */
const DRAG_THRESHOLD = 6;

const levelColor = (level: number) => `var(--mirai-ward-${level + 1})`;

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** ms かけて 0→1 を渡す。返した関数で止める */
function animate(ms: number, onFrame: (ratio: number) => void): () => void {
  let frame = 0;
  let start: number | undefined;
  const step = (now: number) => {
    start ??= now;
    const ratio = Math.min(1, (now - start) / ms);
    onFrame(easeOut(ratio));
    if (ratio < 1) frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
  return () => cancelAnimationFrame(frame);
}

interface WardMap3dProps {
  chips: WardChip[];
}

/**
 * 区ごとの議案の数を高さにした横浜市の立体地図。
 * 横になぞるかボタンで回り、区を押すと下に件数と一覧へのリンクが出る。
 * 同じ件数は「住んでいる区で探す」に文字のボタンでも並んでいる。
 */
export function WardMap3d({ chips }: WardMap3dProps) {
  const top = topWard(chips);
  const [selected, setSelected] = useState(top?.ward);
  const [degrees, setDegrees] = useState(0);
  const [grow, setGrow] = useState(1);
  // 読み上げに伝える文。選んだときだけ入れる（ふりがなの対象にならない div に置く）
  const [announcement, setAnnouncement] = useState("");
  const [frameSize, setFrameSize] = useState<{ width: number; rem: number }>();
  const frameRef = useRef<HTMLDivElement>(null);
  const stopTurn = useRef<(() => void) | undefined>(undefined);
  /** 回し終わったときの角度 */
  const target = useRef(0);
  const drag = useRef<
    | { id: number; x: number; y: number; from: number; moved: boolean }
    | undefined
  >(undefined);
  // なぞって回したあとの click では、区を選ばない
  const dragged = useRef(false);

  // 画面に入ったら、平らな地図から立ち上がる（動きを減らす設定の人には初めから立てておく）
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame || prefersReducedMotion()) return;
    if (frame.getBoundingClientRect().top < window.innerHeight) return;
    setGrow(0);
    let stop: (() => void) | undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        stop = animate(RISE_MS, setGrow);
      },
      { threshold: 0.35 }
    );
    observer.observe(frame);
    return () => {
      observer.disconnect();
      stop?.();
    };
  }, []);

  useEffect(() => () => stopTurn.current?.(), []);

  // 欄の幅と「文字を大きく」に合わせて、地図の上の字の大きさを決める
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const observer = new ResizeObserver(() => {
      const rem = getComputedStyle(document.documentElement).fontSize;
      setFrameSize({ width: frame.clientWidth, rem: Number.parseFloat(rem) });
    });
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  const counts = useMemo(
    () => new Map(chips.map((c) => [c.ward, c.count])),
    [chips]
  );
  const map = useMemo(
    () => buildWardMap3d(SHAPES, counts, degrees, grow),
    [counts, degrees, grow]
  );

  if (!top) return null;

  const { viewBox } = map;
  const labelSize = wardLabelSize(viewBox, frameSize?.width, frameSize?.rem);
  const labels = placeWardLabels(map.blocks, labelSize, selected);
  const selectedChip = chips.find((c) => c.ward === selected) ?? top;

  // 角度を増やすと、手前の側が左へ動く（なぞったときと同じ向き）
  const turn = (step: number) => {
    stopTurn.current?.();
    const to = nextTurn(target.current, step);
    target.current = to;
    if (prefersReducedMotion()) {
      setDegrees(to);
      return;
    }
    stopTurn.current = animate(TURN_MS, (ratio) =>
      setDegrees(degrees + (to - degrees) * ratio)
    );
  };

  const select = (ward: string) => {
    setSelected(ward);
    setAnnouncement(`${ward}、${counts.get(ward) ?? 0}件`);
  };

  const onPointerDown = (e: PointerEvent<SVGSVGElement>) => {
    // 2 本目の指が来たら、広げて拡大する操作なので回さない
    if (!e.isPrimary || e.button !== 0) {
      drag.current = undefined;
      return;
    }
    stopTurn.current?.();
    target.current = degrees;
    dragged.current = false;
    drag.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      from: degrees,
      moved: false,
    };
  };
  const onPointerMove = (e: PointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    // 地図の外でボタンを離していたら終わり
    if (e.buttons === 0) {
      drag.current = undefined;
      return;
    }
    const dx = e.clientX - d.x;
    // 縦や斜めのスクロールでは回さない
    const sideways = Math.abs(dx) > Math.abs(e.clientY - d.y);
    if (!d.moved && (Math.abs(dx) < DRAG_THRESHOLD || !sideways)) return;
    if (!d.moved) {
      d.moved = true;
      dragged.current = true;
      // 地図の外へ出ても回し続けられるように
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    // 手前の側が指について来る向き
    target.current = d.from - dx * DRAG_DEGREES;
    setDegrees(target.current);
  };
  const endDrag = () => {
    drag.current = undefined;
  };

  return (
    <section
      aria-labelledby="ward-map-heading"
      className="flex flex-col gap-3 rounded-2xl bg-white p-4 print:hidden"
    >
      <h2 id="ward-map-heading" className="text-lg font-bold leading-[1.48]">
        <IconLabel icon={MapIcon}>立体地図で見る、区ごとの議案</IconLabel>
      </h2>
      <p className="text-base">
        高い区ほど、その区の場所が出てくる議案が多くあります。区を押すと件数が出ます。
      </p>

      <div ref={frameRef} className="mx-auto w-full max-w-[34rem]">
        <svg
          role="img"
          aria-label={`横浜市の18区を、議案の数だけ高くした立体の地図。いちばん多いのは${top.ward}の${top.count}件です。区ごとの件数は「住んでいる区で探す」に並んでいます。`}
          viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.width} ${viewBox.height}`}
          // 回しても下の文が動かないよう、枠の形は変えない
          className="aspect-square w-full touch-pan-y touch-pinch-zoom select-none"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          {map.blocks.map((block) => (
            // biome-ignore lint/a11y/noStaticElementInteractions: キーボードと読み上げでは「住んでいる区で探す」のボタンを使う（地図は 1 枚の絵として読む）
            <g
              key={block.ward}
              className="ward-block"
              style={
                {
                  "--ward":
                    block.ward === selectedChip.ward
                      ? "var(--mirai-star)"
                      : levelColor(block.level),
                } as CSSProperties
              }
              onClick={() => {
                if (!dragged.current) select(block.ward);
              }}
            >
              <path className="ward-block-light" d={block.sides.light} />
              <path className="ward-block-dark" d={block.sides.dark} />
              <path className="ward-block-top" d={block.top} />
            </g>
          ))}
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
              {label.count !== undefined && (
                <tspan x={label.x} dy={labelSize}>
                  {label.count}
                </tspan>
              )}
            </text>
          ))}
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => turn(TURN_STEP)}>
            <RotateCw aria-hidden />
            <span>左へ回す</span>
          </Button>
          <Button variant="outline" onClick={() => turn(-TURN_STEP)}>
            <RotateCcw aria-hidden />
            <span>右へ回す</span>
          </Button>
        </div>
        <p className="flex items-center gap-2 text-sm">
          <span>少ない</span>
          <span className="flex" aria-hidden>
            {Array.from({ length: WARD_LEVELS }, (_, level) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: 段の番号そのもの
                key={level}
                className="h-4 w-5"
                style={{ backgroundColor: levelColor(level) }}
              />
            ))}
          </span>
          <span>多い</span>
        </p>
      </div>

      {/* 区を変えたら作り直す（ふりがなが付いた文字を React が書き換えないように） */}
      <Link
        key={selectedChip.ward}
        href={routes.searchByWard(selectedChip.ward) as Route}
        className="flex min-h-14 items-center justify-between gap-2 rounded-2xl border border-primary-accent px-4 py-3 text-base font-bold transition-colors hover:bg-mirai-surface-muted"
      >
        <span>
          <span className="inline-block">{selectedChip.ward}の議案</span>{" "}
          <span className="inline-block">{selectedChip.count}件を見る</span>
        </span>
        <ChevronRight
          className="size-5 shrink-0 text-primary-accent"
          aria-hidden
        />
      </Link>
      <div role="status" className="sr-only">
        {announcement}
      </div>
      <p className="text-sm text-mirai-text-secondary">
        令和元年からの議案のうち、要約に場所（施設・工事・道路など）の区が書かれたものだけです。市の全体にかかる議案は入っていません。区の形は
        <Link href={routes.photoCredits()} className="underline">
          国のデータを加工
        </Link>
        したものです。
      </p>
    </section>
  );
}
