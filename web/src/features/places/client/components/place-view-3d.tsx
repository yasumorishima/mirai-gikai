"use client";

import {
  ArrowUp,
  Map as MapIcon,
  RotateCcw,
  RotateCw,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { PRESS_CLASS } from "@/components/press-style";
import { Button } from "@/components/ui/button";
import { routes } from "@/lib/routes";
import {
  firstDistance,
  isPlaceModel,
  type PlaceView,
  seenFrom,
  TURN_STEP,
  ZOOM_STEP,
  zoomed,
} from "../../shared/utils/place-scene";
import type { Place } from "../../shared/utils/places";
import type { PlaceRenderer } from "../utils/place-renderer";

const MOVE_MS = 350;
/** 横へなぞったとき、1px で回す角度 */
const DRAG_DEGREES = 0.45;
/** これより動いたら、押したのではなく回したとみなす（px） */
const DRAG_THRESHOLD = 6;
/** これより長く押していたら、押したのではなく触れていただけとみなす */
const LONG_PRESS_MS = 600;
/** 端末が絵を捨てたあと、これだけ待っても戻らなければ「出せませんでした」にする */
const RESTORE_MS = 3000;

type Status = "waiting" | "ready" | "failed";

async function loadPlace(id: string) {
  const photo = new Image();
  photo.src = `/places/${id}.jpg`;
  const [model, renderer] = await Promise.all([
    fetch(`/places/${id}.json`).then((res): Promise<unknown> => {
      if (!res.ok) throw new Error(`立体のデータを読めません: ${res.status}`);
      return res.json();
    }),
    import("../utils/place-renderer"),
    photo.decode(),
  ]);
  if (!isPlaceModel(model)) throw new Error("立体のデータの形がちがいます");
  return { model, photo, create: renderer.createPlaceRenderer };
}

/**
 * 議案の場所と、まわりの建物の立体。折りたたみを開いて画面に入るまで、何も読み込まない。
 * 横になぞるかボタンで回り、ボタンで近づく。どんな所かは、すぐ外に文でも書く。
 */
export function PlaceView3d({
  place,
  hint,
}: {
  place: Pick<Place, "id" | "name" | "label" | "yaw" | "distance">;
  /** 絵の見方。絵が出たときだけ添える */
  hint: ReactNode;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<Status>("waiting");
  const [attempt, setAttempt] = useState(0);
  const [announcement, setAnnouncement] = useState("");
  const frameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const northRef = useRef<HTMLDivElement>(null);
  const renderer = useRef<PlaceRenderer | undefined>(undefined);
  const view = useRef<PlaceView | undefined>(undefined);
  /** 動き終わったときの向きと離れ方 */
  const goal = useRef<PlaceView | undefined>(undefined);
  const frame = useRef(0);
  const drag = useRef<
    | { id: number; x: number; y: number; yaw: number; moved: boolean }
    | undefined
  >(undefined);

  /** 絵を押し始めた時。回したら消す（回したあとの click で、市の全体へ飛ばないように） */
  const pressedAt = useRef<number | undefined>(undefined);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    // 畳んである間は大きさが無い
    if (!renderer.current || !view.current || !canvas?.clientWidth) return;
    const { x, y } = renderer.current.draw(view.current);
    if (pinRef.current) {
      pinRef.current.style.left = `${x * 100}%`;
      pinRef.current.style.top = `${y * 100}%`;
    }
    if (northRef.current) {
      northRef.current.style.transform = `rotate(${view.current.yaw}deg)`;
    }
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: 「もう一度読み込む」で attempt が変わったら読み直す
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let gone = false;
    let remake: (() => void) | undefined;
    let giveUp: number | undefined;

    const fail = (error: unknown) => {
      if (gone) return;
      console.error("立体を出せませんでした", error);
      renderer.current = undefined;
      setStatus("failed");
    };
    const start = async () => {
      const { model, photo, create } = await loadPlace(place.id);
      if (gone) return;
      const make = () => {
        const made = create(canvas, model, photo);
        renderer.current = made;
        view.current ??= {
          yaw: place.yaw,
          distance: place.distance ?? firstDistance(made.top),
        };
        goal.current = view.current;
        draw();
      };
      make();
      remake = make;
      setStatus("ready");
    };

    const seen = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        seen.disconnect();
        start().catch(fail);
      },
      { rootMargin: "200px" }
    );
    seen.observe(canvas);
    const resized = new ResizeObserver(draw);
    resized.observe(canvas);
    // 「画面の色」を変えたら、同じ向きのまま塗り直す
    const recolored = new MutationObserver(draw);
    recolored.observe(document.documentElement, {
      attributeFilter: ["class"],
    });

    // ほかのアプリを使っている間に端末が絵を捨てることがある。戻ったら描き直す
    const onLost = (event: Event) => {
      event.preventDefault();
      cancelAnimationFrame(frame.current);
      renderer.current = undefined;
      window.clearTimeout(giveUp);
      giveUp = window.setTimeout(
        () => fail(new Error("絵が戻りません")),
        RESTORE_MS
      );
    };
    const onRestored = () => {
      window.clearTimeout(giveUp);
      try {
        remake?.();
        if (renderer.current) setStatus("ready");
      } catch (error) {
        fail(error);
      }
    };
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);
    return () => {
      gone = true;
      window.clearTimeout(giveUp);
      cancelAnimationFrame(frame.current);
      seen.disconnect();
      resized.disconnect();
      recolored.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
    };
  }, [place.id, place.yaw, place.distance, attempt, draw]);

  const moveTo = (to: PlaceView) => {
    const from = view.current;
    if (!from) return;
    goal.current = to;
    cancelAnimationFrame(frame.current);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      view.current = to;
      draw();
      return;
    }
    let begin: number | undefined;
    const step = (now: number) => {
      begin ??= now;
      const t = Math.min(1, (now - begin) / MOVE_MS);
      const ratio = 1 - (1 - t) ** 3;
      view.current = {
        yaw: from.yaw + (to.yaw - from.yaw) * ratio,
        distance: from.distance + (to.distance - from.distance) * ratio,
      };
      draw();
      if (t < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  };

  // 同じ文が続いても読み上げられるように、見えない空白を付けたり外したりする
  const announce = (text: string) =>
    setAnnouncement((last) => (last === text ? `${text}\u00a0` : text));

  // 角度を増やすと、手前の側が左へ動く（なぞったときと同じ向き）
  const turn = (step: number) => {
    if (!goal.current) return;
    const yaw = goal.current.yaw + step;
    moveTo({ ...goal.current, yaw });
    announce(`${seenFrom(yaw)}の空から見ています`);
  };
  const zoom = (by: number) => {
    if (!goal.current) return;
    const distance = zoomed(goal.current.distance, by);
    const same = distance === goal.current.distance;
    moveTo({ ...goal.current, distance });
    const way = by < 1 ? "近づ" : "遠ざか";
    announce(
      same
        ? `これより${way}${by < 1 ? "け" : "れ"}ません`
        : `${way}${by < 1 ? "き" : "り"}ました`
    );
  };

  const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    // 2 本目の指が来たら、広げて拡大する操作なので回さない
    if (!e.isPrimary || e.button !== 0 || !view.current) {
      drag.current = undefined;
      pressedAt.current = undefined;
      return;
    }
    cancelAnimationFrame(frame.current);
    goal.current = view.current;
    pressedAt.current = e.timeStamp;
    drag.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      yaw: view.current.yaw,
      moved: false,
    };
  };
  const onPointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId || !view.current) return;
    if (e.buttons === 0) {
      drag.current = undefined;
      return;
    }
    const dx = e.clientX - d.x;
    // 縦や斜めに動かしただけのときも、絵を押したことにしない
    if (Math.hypot(dx, e.clientY - d.y) >= DRAG_THRESHOLD) {
      pressedAt.current = undefined;
    }
    // 縦や斜めのスクロールでは回さない
    const sideways = Math.abs(dx) > Math.abs(e.clientY - d.y);
    if (!d.moved && (Math.abs(dx) < DRAG_THRESHOLD || !sideways)) return;
    if (!d.moved) {
      d.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    view.current = { ...view.current, yaw: d.yaw - dx * DRAG_DEGREES };
    goal.current = view.current;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(draw);
  };
  const endDrag = () => {
    drag.current = undefined;
  };

  const onClick = (e: MouseEvent<HTMLCanvasElement>) => {
    const from = pressedAt.current;
    if (from === undefined || e.timeStamp - from > LONG_PRESS_MS) return;
    router.push(routes.city3d({ place: place.id, whole: "1" }));
  };

  const controls = [
    { label: "左へ回す", icon: RotateCw, onClick: () => turn(TURN_STEP) },
    { label: "右へ回す", icon: RotateCcw, onClick: () => turn(-TURN_STEP) },
    { label: "近づく", icon: ZoomIn, onClick: () => zoom(1 / ZOOM_STEP) },
    { label: "遠ざかる", icon: ZoomOut, onClick: () => zoom(ZOOM_STEP) },
  ];

  return (
    <div className="flex flex-col gap-3 print:hidden">
      <div
        ref={frameRef}
        tabIndex={-1}
        className="relative h-[min(100vw,26rem)] overflow-hidden rounded-xl border border-mirai-panel bg-mirai-surface-grouped"
      >
        {/* 一度止まった canvas は描き直せないので、読み直すたびに作り直す */}
        {/* キーボードと読み上げでは、絵の左下の「横浜市の全体を見る」を使う */}
        <canvas
          key={attempt}
          ref={canvasRef}
          role="img"
          aria-label={`${place.name}と、まわりの建物の立体の絵`}
          className={`size-full cursor-pointer touch-pan-y touch-pinch-zoom select-none ${status === "ready" ? "" : "invisible"}`}
          onClick={onClick}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        />
        <div aria-hidden className={status === "ready" ? "" : "hidden"}>
          <div
            ref={pinRef}
            className="pointer-events-none absolute flex -translate-x-1/2 -translate-y-full flex-col items-center"
          >
            <span className="whitespace-nowrap rounded-full bg-primary px-3 py-1 text-sm font-bold text-primary-foreground">
              {place.label}
            </span>
            <span className="h-5 w-0.5 bg-primary" />
          </div>
          <div
            ref={northRef}
            className="pointer-events-none absolute top-2 right-2 flex size-11 flex-col items-center justify-center rounded-full border border-mirai-panel bg-white text-xs font-bold leading-none"
          >
            <ArrowUp className="size-4" aria-hidden />
            <span>北</span>
          </div>
        </div>
        {status !== "ready" && (
          <div
            key={status}
            role="status"
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center text-base"
          >
            {status === "waiting" ? (
              <span>読み込んでいます</span>
            ) : (
              <>
                <span>立体の絵を出せませんでした。</span>
                <Button
                  variant="outline"
                  className="h-11"
                  onClick={() => {
                    // 押したボタンが消えるので、キーボードの位置を枠に残す
                    frameRef.current?.focus({ preventScroll: true });
                    setStatus("waiting");
                    setAttempt(attempt + 1);
                  }}
                >
                  <span>もう一度読み込む</span>
                </Button>
              </>
            )}
          </div>
        )}
        {/* 絵を出せない端末でも、市の全体へは行けるように、いつも出す */}
        <Link
          href={routes.city3d({ place: place.id, whole: "1" })}
          className={`absolute bottom-2 left-2 flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-bold ${PRESS_CLASS}`}
        >
          <MapIcon
            className="size-4 shrink-0 text-primary-accent"
            aria-hidden
          />
          <span>横浜市の全体を見る</span>
        </Link>
      </div>
      {status === "ready" && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 large-font:sm:grid-cols-2 large-font:md:grid-cols-4">
          {controls.map(({ label, icon: Icon, onClick }) => (
            <Button
              key={label}
              variant="outline"
              className="h-12 px-2"
              onClick={onClick}
            >
              <Icon aria-hidden />
              <span>{label}</span>
            </Button>
          ))}
        </div>
      )}
      {status === "ready" && hint}
      <div className="sr-only" aria-live="polite">
        {announcement}
      </div>
    </div>
  );
}
