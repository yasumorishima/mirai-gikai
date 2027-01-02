"use client";

import {
  ChevronRight,
  Map as MapIcon,
  Play,
  Pointer,
  RotateCcw,
  RotateCw,
  Square,
} from "lucide-react";
import type { Route } from "next";
import {
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { FOLD_SUMMARY_GIST_CLASS, FoldMark } from "@/components/fold-mark";
import { IconLabel } from "@/components/icon-label";
import Link from "@/components/link";
import { PRESS_CLASS, PRESS_SELECTED_CLASS } from "@/components/press-style";
import { Button } from "@/components/ui/button";
import { routes, WARD_MAP_ANCHOR } from "@/lib/routes";
import { crawlRel } from "@/lib/seo/crawl-rules";
import wardShapes from "../../shared/data/ward-shapes.json";
import type { WardChip } from "../../shared/utils/bill-wards";
import {
  blendHeights,
  buildWardMap3d,
  easeOut,
  highest,
  nextTurn,
  placeWardLabels,
  toHeights,
  topWard,
  WARD_LEVELS,
  type WardHeights,
  type WardShape,
  wardAtPoint,
  wardLabelSize,
} from "../../shared/utils/ward-map-3d";
import { eraYear, type WardYear } from "../../shared/utils/ward-years";

const SHAPES = wardShapes as WardShape[];
const FLAT: WardHeights = new Map();
/** ボタンを 1 回押して回す角度 */
const TURN_STEP = 45;
const TURN_MS = 500;
const RISE_MS = 1100;
/** 年を変えたとき、高さが変わる時間 */
const CHANGE_MS = 600;
/** 「古い年から順に見る」で 1 年を見せる時間 */
const PLAY_MS = 1800;
/** 横へなぞったとき、1px で回す角度 */
const DRAG_DEGREES = 0.5;
/** これより動いたら、押したのではなく回したとみなす（px） */
const DRAG_THRESHOLD = 6;

/** 区の名前の字から、この距離までを押したら、その区とみなす（px。別の区の形の上／海など） */
const LABEL_REACH = { shape: 7, outside: 28 };

const levelColor = (level: number) => `var(--mirai-ward-${level + 1})`;

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const mostOf = (counts: Record<string, number>) =>
  Math.max(0, ...Object.values(counts));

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

/** 年のボタン。label は読み上げ用の名前（見えている字だけでは何の年か分からないとき） */
function YearButton({
  label,
  pressed,
  onClick,
  children,
}: {
  label?: string;
  pressed: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <Button
      variant="outline"
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
      className={`h-11 min-w-0 px-0 text-base ${pressed ? PRESS_SELECTED_CLASS : ""}`}
    >
      <span>{children}</span>
    </Button>
  );
}

interface WardMap3dProps {
  chips: WardChip[];
  /** 年ごとの件数（新しい年が先） */
  years: WardYear[];
}

/**
 * 区ごとの議案の数を高さにした横浜市の立体地図。
 * 横になぞるかボタンで回り、区を押すと下に件数と一覧へのリンクが出る。
 * 年を選ぶと、その年の件数の高さに変わる。
 * 同じ件数は文字でも出している（全部の年は「住んでいる区」のボタン、年ごとは区の一覧の YearBars）。
 */
export function WardMap3d({ chips, years }: WardMap3dProps) {
  const total = useMemo(
    () => Object.fromEntries(chips.map((c) => [c.ward, c.count])),
    [chips]
  );
  // 年どうしは比べられるように、どの年も同じ物差しにする（いちばん多い年のいちばん多い区が 1）
  const { totalHeights, yearHeights, reach } = useMemo(() => {
    const yearMax = Math.max(0, ...years.map((y) => mostOf(y.counts)));
    const totalHeights = toHeights(total, mostOf(total));
    const yearHeights = new Map(
      years.map((y) => [y.year, toHeights(y.counts, yearMax)])
    );
    return {
      totalHeights,
      yearHeights,
      reach: highest([totalHeights, ...yearHeights.values()]),
    };
  }, [total, years]);

  const [selected, setSelected] = useState(() => topWard(total));
  /** 選んだ年。無しは全部の年 */
  const [year, setYear] = useState<number>();
  const [playing, setPlaying] = useState(false);
  /** まだ区を選んでいない（押せることを手の絵で知らせる） */
  const [untouched, setUntouched] = useState(true);
  const [degrees, setDegrees] = useState(0);
  const [heights, setHeights] = useState(totalHeights);
  // 読み上げに伝える文。選んだときだけ入れる（ふりがなの対象にならない div に置く）
  const [announcement, setAnnouncement] = useState("");
  const [frameSize, setFrameSize] = useState<{ width: number; rem: number }>();
  const frameRef = useRef<HTMLDivElement>(null);
  /** いま画面に出ている高さ（動いている途中で年を変えても、そこから動かす） */
  const shown = useRef(heights);
  /** 向かう高さ（選んだ年の高さ） */
  const latestGoal = useRef(heights);
  /** 画面に入って立ち上がるのを待っているあいだ true */
  const waiting = useRef(false);
  const stopChange = useRef<(() => void) | undefined>(undefined);
  const stopTurn = useRef<(() => void) | undefined>(undefined);
  /** 回し終わったときの角度 */
  const target = useRef(0);
  const drag = useRef<
    | { id: number; x: number; y: number; from: number; moved: boolean }
    | undefined
  >(undefined);
  // なぞって回したあとの click では、区を選ばない
  const dragged = useRef(false);
  const pressedAt = useRef<{ x: number; y: number } | undefined>(undefined);

  const show = useCallback((next: WardHeights) => {
    shown.current = next;
    setHeights(next);
  }, []);

  const changeTo = useCallback(
    (to: WardHeights, ms: number) => {
      stopChange.current?.();
      if (prefersReducedMotion()) {
        show(to);
        return;
      }
      const from = shown.current;
      stopChange.current = animate(ms, (ratio) =>
        show(blendHeights(from, to, ratio))
      );
    },
    [show]
  );

  // 画面に入ったら、平らな地図から立ち上がる（動きを減らす設定の人には初めから立てておく）。
  // 最初の 1 回だけ。ページの中身が読み直されても、平らに戻さない
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame || prefersReducedMotion()) return;
    // 初めから見えているなら、立てたままにする。
    // 畳んである間も位置は返るので、開いているかで見る（開いて見えたときに立ち上げる）
    const folded = frame.closest("details")?.open === false;
    if (!folded && frame.getBoundingClientRect().top < window.innerHeight) {
      return;
    }
    show(FLAT);
    waiting.current = true;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        waiting.current = false;
        changeTo(latestGoal.current, RISE_MS);
      },
      { threshold: 0.35 }
    );
    observer.observe(frame);
    return () => observer.disconnect();
  }, [show, changeTo]);

  // 選んだ年の高さにする。まだ立ち上がっていなければ、立ち上がるときにその年の高さになる
  const goal =
    (year === undefined ? undefined : yearHeights.get(year)) ?? totalHeights;
  useEffect(() => {
    latestGoal.current = goal;
    if (waiting.current || shown.current === goal) return;
    changeTo(goal, CHANGE_MS);
  }, [goal, changeTo]);

  const chooseYear = useCallback(
    (next: number | undefined) => {
      setYear(next);
      const counts = years.find((y) => y.year === next)?.counts ?? total;
      const top = topWard(counts);
      setAnnouncement(
        `${next === undefined ? "全部の年" : eraYear(next)}、${
          top ? `いちばん多いのは${top}の${counts[top]}件` : "議案はありません"
        }`
      );
    },
    [years, total]
  );

  // 「古い年から順に見る」：1 年ずつ進み、いちばん新しい年で止まる
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      const index = years.findIndex((y) => y.year === year);
      if (index > 0) chooseYear(years[index - 1].year);
      if (index <= 1) setPlaying(false);
    }, PLAY_MS);
    return () => clearTimeout(timer);
  }, [playing, year, years, chooseYear]);

  useEffect(
    () => () => {
      stopChange.current?.();
      stopTurn.current?.();
    },
    []
  );

  // 欄の幅と「文字を大きく」に合わせて、地図の上の字の大きさを決める
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const observer = new ResizeObserver(() => {
      // 畳んである間に幅が 0 になるブラウザでは、字の大きさを決めない
      if (frame.clientWidth === 0) return;
      const rem = getComputedStyle(document.documentElement).fontSize;
      setFrameSize({ width: frame.clientWidth, rem: Number.parseFloat(rem) });
    });
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  const map = useMemo(
    () => buildWardMap3d(SHAPES, heights, degrees, reach),
    [heights, degrees, reach]
  );

  if (!selected) return null;

  const mostWard = topWard(total);

  const counts = years.find((y) => y.year === year)?.counts ?? total;
  const yearName = year === undefined ? "" : eraYear(year);
  const top = topWard(counts);
  const { viewBox } = map;
  const labelSize = wardLabelSize(viewBox, frameSize?.width, frameSize?.rem);
  const labels = placeWardLabels(map.blocks, counts, labelSize, selected);
  const hintAt = labels.find((label) => label.ward === selected);
  const selectedCount = counts[selected] ?? 0;

  const pickYear = (next: number | undefined) => {
    setPlaying(false);
    chooseYear(next);
  };

  const togglePlay = () => {
    if (!playing) chooseYear(years.at(-1)?.year);
    setPlaying(!playing);
  };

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

  const select = (name: string | undefined) => {
    // 画面から読んだ名前はそのまま使わず、18 区の中にあるものだけを受け付ける
    const ward = SHAPES.find((shape) => shape.ward === name)?.ward;
    if (!ward) return;
    setSelected(ward);
    setUntouched(false);
    setAnnouncement(
      `${yearName && `${yearName}の`}${ward}、${counts[ward] ?? 0}件`
    );
  };

  // 形だけで決めると、小さな区は指で押しにくいので、名前の近くも拾う
  const onMapClick = (e: MouseEvent<SVGSVGElement>) => {
    // 押してから離すまでに動いていたら、区を選ぶつもりではない
    const from = pressedAt.current;
    const moved = from && Math.hypot(e.clientX - from.x, e.clientY - from.y);
    if (dragged.current || (moved ?? 0) > DRAG_THRESHOLD * 2) return;
    const matrix = e.currentTarget.getScreenCTM();
    if (!matrix) return;
    const under =
      e.target instanceof Element
        ? e.target.closest<SVGGElement>("[data-ward]")?.dataset.ward
        : undefined;
    select(
      wardAtPoint(
        labels,
        labelSize,
        new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse()),
        under,
        {
          shape: LABEL_REACH.shape / matrix.a,
          outside: LABEL_REACH.outside / matrix.a,
        }
      )
    );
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
    pressedAt.current = { x: e.clientX, y: e.clientY };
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
      className="rounded-2xl border border-mirai-panel bg-white print:hidden"
    >
      {/* トップを短く保つため畳んでおく。閉じたままでも、いちばん多い区は読めるようにする */}
      <details
        id={WARD_MAP_ANCHOR}
        onToggle={(e) => {
          // 見ていない間に年が進まないように
          if (!e.currentTarget.open) setPlaying(false);
        }}
      >
        <summary className={FOLD_SUMMARY_GIST_CLASS}>
          <h2
            id="ward-map-heading"
            className="text-lg font-bold leading-[1.48]"
          >
            <IconLabel icon={MapIcon}>
              <span className="inline-block">立体地図で見る、</span>
              <span className="inline-block">区ごとの議案</span>
            </IconLabel>
          </h2>
          <span className="row-span-2">
            <FoldMark />
          </span>
          {mostWard && (
            <span className="text-sm text-mirai-text">
              {`いちばん多いのは${mostWard}の${total[mostWard]}件`}
            </span>
          )}
        </summary>
        <div className="flex flex-col gap-3 px-4 pb-4">
          <p className="text-base">
            高い区ほど、その区の場所が出てくる議案が多くあります。
          </p>

          {years.length > 1 && (
            <fieldset className="min-w-0">
              {/* min-w-0: fieldset は、既定では中身の幅より縮まない */}
              <legend className="mb-2 text-base font-bold">
                年をえらぶ（令和）
              </legend>
              <div className="grid grid-cols-5 gap-2 big-text:grid-cols-3">
                <YearButton
                  pressed={year === undefined}
                  onClick={() => pickYear(undefined)}
                >
                  全部
                </YearButton>
                {years.map((y) => (
                  <YearButton
                    key={y.year}
                    label={`${eraYear(y.year)}（${y.year}年）`}
                    pressed={year === y.year}
                    onClick={() => pickYear(y.year)}
                  >
                    {eraYear(y.year).replace("令和", "")}
                  </YearButton>
                ))}
              </div>
              <Button
                variant="outline"
                className="mt-2 h-11 w-full big-text:h-auto big-text:whitespace-normal"
                onClick={togglePlay}
              >
                {playing ? <Square aria-hidden /> : <Play aria-hidden />}
                {/* 文が変わるときは作り直す（ふりがなが付いた文字を書き換えないように） */}
                <span key={playing ? "stop" : "play"}>
                  {playing ? "止める" : "古い年から順に見る"}
                </span>
              </Button>
            </fieldset>
          )}

          {/* 順に見ているあいだ、地図のすぐ上でどの年かが分かるように */}
          <p key={`year-${year}`} className="text-center text-lg font-bold">
            {year === undefined
              ? "令和元年からの全部"
              : `${yearName}（${year}年）`}
          </p>

          <p className="flex items-center justify-center gap-2 rounded-2xl bg-mirai-surface-grouped px-4 py-3 text-lg font-bold">
            <Pointer
              className="size-6 shrink-0 text-primary-accent"
              aria-hidden
            />
            <span>
              <span className="inline-block">知りたい区を</span>
              <span className="inline-block">押してください</span>
            </span>
          </p>

          <div ref={frameRef} className="mx-auto w-full max-w-[34rem]">
            {/* biome-ignore lint/a11y/useKeyWithClickEvents: キーボードと読み上げでは、下の「区の名前で選ぶ」を使う（地図は 1 枚の絵として読む） */}
            <svg
              role="img"
              aria-label={`横浜市の18区を、${yearName || "令和元年から"}の議案の数だけ高くした立体の地図。${
                top ? `いちばん多いのは${top}の${counts[top]}件です。` : ""
              }区ごとの件数は、下の「区の名前で選ぶ」に並んでいます。`}
              viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.width} ${viewBox.height}`}
              // 回しても下の文が動かないよう、枠の形は変えない
              className="aspect-square w-full touch-pan-y touch-pinch-zoom select-none"
              onClick={onMapClick}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
            >
              {map.blocks.map((block) => (
                <g
                  key={block.ward}
                  data-ward={block.ward}
                  className="ward-block"
                  style={
                    {
                      "--ward":
                        block.ward === selected
                          ? "var(--mirai-star)"
                          : levelColor(block.level),
                    } as CSSProperties
                  }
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
                    <tspan
                      x={label.inline ? undefined : label.x}
                      dx={label.inline ? labelSize * 0.25 : undefined}
                      dy={label.inline ? undefined : labelSize}
                    >
                      {label.count}
                    </tspan>
                  )}
                </text>
              ))}
              {/* 平らなまま立ち上がるのを待つ間は出さない（画面に入ってから動くように） */}
              {untouched && heights !== FLAT && hintAt && (
                <Pointer
                  aria-hidden
                  className="ward-hint"
                  x={hintAt.x - labelSize * 0.4}
                  y={hintAt.y + labelSize * 1.1}
                  width={labelSize * 2.4}
                  height={labelSize * 2.4}
                />
              )}
            </svg>
          </div>

          {/* 押した結果は、押した指のすぐ下で見えるように、地図の次に置く */}
          {/* 区や年を変えたら作り直す（ふりがなが付いた文字を React が書き換えないように） */}
          {selectedCount > 0 ? (
            <Link
              key={`${selected}-${year}`}
              href={routes.searchByWard(selected, year) as Route}
              rel={crawlRel(routes.searchByWard(selected, year))}
              className={`flex min-h-14 items-center justify-between gap-2 rounded-2xl px-4 py-3 text-base font-bold ${PRESS_CLASS}`}
            >
              <span>
                <span className="inline-block">
                  {yearName && `${yearName}の`}
                  {selected}の議案
                </span>{" "}
                <span className="inline-block">{selectedCount}件を見る</span>
              </span>
              <ChevronRight
                className="size-5 shrink-0 text-primary-accent"
                aria-hidden
              />
            </Link>
          ) : (
            <p
              key={`${selected}-${year}`}
              className="flex min-h-14 items-center rounded-2xl bg-mirai-surface-grouped px-4 py-3 text-base font-bold"
            >
              {`${yearName && `${yearName}の`}${selected}の議案はありません`}
            </p>
          )}

          <Link
            key={`summary-${selected}`}
            href={routes.wards(selected)}
            className={`flex min-h-14 items-center justify-between gap-2 rounded-2xl px-4 py-3 text-base font-bold ${PRESS_CLASS}`}
          >
            <span>
              <span className="inline-block">{selected}のまとめ</span>
              <span className="inline-block">（市の施設・工事も）</span>
            </span>
            <ChevronRight
              className="size-5 shrink-0 text-primary-accent"
              aria-hidden
            />
          </Link>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <label htmlFor="ward-map-select" className="shrink-0 text-base">
              <span>区の名前で選ぶ</span>
            </label>
            <select
              id="ward-map-select"
              value={selected}
              onChange={(e) => select(e.target.value)}
              className="h-12 big-text:h-[3rem] min-w-0 flex-1 basis-44 rounded-2xl border border-input bg-white px-3 text-base"
            >
              {SHAPES.map(({ ward }) => (
                <option key={ward} value={ward}>
                  {`${ward}（${counts[ward] ?? 0}件）`}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => turn(TURN_STEP)}>
                <RotateCw aria-hidden />
                <span>左へ回す</span>
              </Button>
              <Button variant="outline" onClick={() => turn(-TURN_STEP)}>
                <RotateCcw aria-hidden />
                <span>右へ回す</span>
              </Button>
            </div>
            <p className="flex flex-wrap items-center gap-2 text-sm">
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

          <div role="status" className="sr-only">
            {announcement}
          </div>
          {/* <p> だと、ふりがなが中身を書き換えて Link が効かなくなる */}
          <div role="paragraph" className="text-sm text-mirai-text-secondary">
            <span>
              要約に場所（施設・工事・道路など）の区が書かれた議案だけを数えています。市の全体にかかる議案は入っていません。年ごとの高さは、どの年も同じ物差しです（「全部」とはちがいます）。区の形は
            </span>
            <Link href={routes.photoCredits()} className="underline">
              国のデータを加工
            </Link>
            <span>したものです。</span>
          </div>
        </div>
      </details>
    </section>
  );
}
