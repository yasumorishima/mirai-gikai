"use client";

import {
  ArrowUp,
  Maximize,
  RotateCcw,
  RotateCw,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { Button } from "@/components/ui/button";
import { PLACE_PARAM, WARD_PARAM, WHOLE_PARAM } from "@/lib/routes";
import {
  between,
  type CityView,
  clampView,
  FARTHEST,
  follow,
  groundUnder,
  type Meters,
  NEAREST,
  type Ring,
  readCity,
  wholeCity,
  withoutOverlap,
} from "../../shared/utils/city-scene";
import { seenFrom } from "../../shared/utils/place-scene";
import type { CityRenderer } from "../utils/city-renderer";

const MOVE_MS = 900;
const TURN_STEP = 30;
const ZOOM_STEP = 1.6;
/** これより動いたら、押したのではなく動かしたとみなす（px） */
const DRAG_THRESHOLD = 6;
const LONG_PRESS_MS = 600;
/** 印から、この距離までを押したら、その印とみなす（px） */
const PIN_REACH = 26;
/** 場所を選んだときの離れ方（m） */
const PLACE_DISTANCE = 1150;
/** 近くで見るときの、印の高さ（m） */
const PIN_HEIGHT = 55;
/** 選んだ場所の印の高さ（m）。塔にも重ならないように上げ、棒で地面とつなぐ */
const CHOSEN_PIN_HEIGHT = 120;
/** これより離れているときだけ、区の名前を出す（m） */
const WARD_NAME_DISTANCE = 4500;
/** これより近づいたら、選んでいない場所の名前も出す（m） */
const PLACE_NAME_DISTANCE = 9000;
/** これより離れていたら、市の全体を見ているとみなす（m） */
const WHOLE_DISTANCE = 25000;
/** 市の全体を札の上に出すとき、絵のまん中に置く所（枠の左上から） */
const ABOVE_BAR = { x: 0.5, y: 0.64 };
/** 端末が絵を捨てたあと、これだけ待っても戻らなければ「出せませんでした」にする */
const RESTORE_MS = 3000;

type Status = "waiting" | "ready" | "failed";
type Point = { x: number; y: number };
export type CityWard = { ward: string } & Meters & { distance: number };
export type CityPlace = {
  id: string;
  ward: string;
  name: string;
  at: Meters;
  /** 建物がよく見える向き */
  yaw: number;
  /** 選んだときに出す、その場所の議案 */
  bar: ReactNode;
};

/** 市の全体の見方。下の議案の札に隠れないよう、少し遠くから上に寄せる */
function wholeAboveBar(aspect: number): CityView {
  const all = wholeCity(aspect);
  const far = clampView({ ...all, distance: all.distance * 1.15 });
  return clampView({ ...far, ...groundUnder(far, aspect, ABOVE_BAR) });
}

async function loadCity() {
  const photo = new Image();
  photo.src = "/places/city/ground.webp";
  const [city, { createCityRenderer }] = await Promise.all([
    fetch("/places/city/city.bin").then(async (res) => {
      if (!res.ok) throw new Error(`市全体を読めません: ${res.status}`);
      return readCity(await res.arrayBuffer());
    }),
    import("../utils/city-renderer"),
    photo.decode(),
  ]);
  return { city, photo, create: createCityRenderer };
}

/**
 * 横浜市の全体の立体。1 本の指で動かし、2 本で広げる・回す。
 * 指で動かせないときも、ボタンと「行きたい所を選ぶ」で同じ所へ行ける。
 */
export function CityView3d({
  rings,
  wards,
  places,
}: {
  rings: readonly Ring[];
  wards: readonly CityWard[];
  places: readonly CityPlace[];
}) {
  const [status, setStatus] = useState<Status>("waiting");
  const [attempt, setAttempt] = useState(0);
  /** 選んだ区の名前か、場所の id */
  const [choice, setChoice] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const frameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const northRef = useRef<HTMLDivElement>(null);
  const wardNames = useRef(new Map<string, HTMLSpanElement | null>());
  const pins = useRef(new Map<string, HTMLSpanElement | null>());
  const pinAt = useRef(new Map<string, Point>());
  const renderer = useRef<CityRenderer | undefined>(undefined);
  const view = useRef<CityView | undefined>(undefined);
  const goal = useRef<CityView | undefined>(undefined);
  const chosen = useRef("");
  const frame = useRef(0);
  /** 選んだ所へ移っている途中か */
  const moving = useRef(false);
  /** 所を選んだあとに、自分で動かしたか */
  const wandered = useRef(false);
  /** 触れている指（canvas の左上からの px） */
  const fingers = useRef(new Map<number, Point>());
  const grabbed = useRef<Meters | undefined>(undefined);
  const pressed = useRef<{ at: Point; time: number } | undefined>(undefined);

  const aspect = () => {
    const canvas = canvasRef.current;
    return canvas?.clientHeight ? canvas.clientWidth / canvas.clientHeight : 1;
  };

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const now = view.current;
    if (!renderer.current || !now || !canvas?.clientWidth) return;
    const spot = renderer.current.draw(now);
    const { clientWidth: width, clientHeight: height } = canvas;
    if (northRef.current) {
      northRef.current.style.transform = `rotate(${now.yaw}deg)`;
    }
    const letter = Number.parseFloat(
      getComputedStyle(document.documentElement).fontSize
    );
    const onScreen = (at: Meters, high: number) => {
      const p = spot(at, high);
      return { x: p.x * width, y: p.y * height };
    };
    const inside = ({ x, y }: Point) =>
      x > 0 && x < width && y > 0 && y < height;

    pinAt.current.clear();
    // 近くでは、印が建物を隠さないように上に浮かせる
    const highOf = (id: string) => {
      if (now.distance >= WARD_NAME_DISTANCE) return 0;
      return id === chosen.current ? CHOSEN_PIN_HEIGHT : PIN_HEIGHT;
    };
    for (const { id, at } of places) {
      const p = onScreen(at, highOf(id));
      const pin = pins.current.get(id);
      if (!pin) continue;
      pin.style.display = inside(p) ? "" : "none";
      if (!inside(p)) continue;
      pinAt.current.set(id, p);
      pin.style.left = `${p.x}px`;
      pin.style.top = `${p.y}px`;
      const pole = onScreen(at, 0).y - p.y;
      pin.style.setProperty("--pole", `${Math.max(0, pole)}px`);
    }
    // 札は、選んだ場所 → 区の名前 → ほかの場所の順に置き、重なるものは出さない
    const named = places
      .filter(
        ({ id }) =>
          pinAt.current.has(id) &&
          (id === chosen.current || now.distance < PLACE_NAME_DISTANCE)
      )
      .map(({ id, name }) => {
        const p = pinAt.current.get(id) ?? { x: 0, y: 0 };
        return {
          key: id,
          x: p.x,
          y: p.y - letter * 2.1,
          width: name.length * letter * 0.875 + letter * 1.5,
          height: letter * 1.9,
        };
      });
    const wardLabels =
      now.distance < WARD_NAME_DISTANCE
        ? []
        : wards
            .map(({ ward, ...at }) => ({
              key: ward,
              ...onScreen(at, 0),
              // 絵の上では「区」を付けない
              width: (ward.length - 1) * letter,
              height: letter * 1.3,
            }))
            .filter(
              ({ x, y, width: w }) =>
                x > w / 2 && x < width - w / 2 && y > 10 && y < height - 10
            );
    const shown = new Map(
      withoutOverlap([
        // 右上の「北」の所には、札を置かない
        { key: "", x: width - 30, y: 30, width: 48, height: 48 },
        ...named.filter((n) => n.key === chosen.current),
        ...wardLabels,
        // 枠から切れる札は出さない（印は出る）
        ...named.filter(
          (n) =>
            n.key !== chosen.current &&
            n.x > n.width / 2 &&
            n.x < width - n.width / 2 &&
            n.y > n.height / 2
        ),
      ]).map((label) => [label.key, label])
    );
    for (const { ward } of wards) {
      const name = wardNames.current.get(ward);
      const label = shown.get(ward);
      if (!name) continue;
      name.style.display = label ? "" : "none";
      if (!label) continue;
      name.style.left = `${label.x}px`;
      name.style.top = `${label.y}px`;
    }
    for (const { id } of places) {
      const pin = pins.current.get(id);
      if (!pin) continue;
      pin.dataset.named = String(shown.has(id));
      pin.dataset.chosen = String(id === chosen.current);
    }
  }, [places, wards]);

  const redraw = useCallback(() => {
    // 移っている途中は、次のひとこまで描かれる（ここで止めると、着く前に止まってしまう）
    if (moving.current) return;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(draw);
  }, [draw]);

  /** 移っている途中なら、今の所で止める */
  const halt = useCallback(() => {
    moving.current = false;
    cancelAnimationFrame(frame.current);
  }, []);

  /** 選んだ区か場所の、見方 */
  const viewOf = useCallback(
    (key: string): CityView | undefined => {
      const place = places.find((p) => p.id === key);
      if (place)
        return { ...place.at, distance: PLACE_DISTANCE, yaw: place.yaw };
      const ward = wards.find((w) => w.ward === key);
      return ward && { x: ward.x, y: ward.y, distance: ward.distance, yaw: 0 };
    },
    [places, wards]
  );

  // biome-ignore lint/correctness/useExhaustiveDependencies: 「もう一度読み込む」で attempt が変わったら読み直す
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let gone = false;
    let remake: (() => void) | undefined;
    let giveUp: number | undefined;
    const fail = (error: unknown) => {
      if (gone) return;
      console.error("市全体の立体を出せませんでした", error);
      renderer.current = undefined;
      setStatus("failed");
    };
    const start = async () => {
      const { city, photo, create } = await loadCity();
      if (gone) return;
      const params = new URLSearchParams(window.location.search);
      const asked =
        [params.get(PLACE_PARAM), params.get(WARD_PARAM)].find(
          (key) => key && viewOf(key)
        ) ?? "";
      const first = viewOf(asked);
      const whole = params.has(WHOLE_PARAM);
      if (first && !view.current) {
        chosen.current = asked;
        setChoice(asked);
      }
      const make = () => {
        renderer.current = create(canvas, city, photo, rings, redraw);
        view.current ??=
          (whole ? undefined : first) ??
          (first ? wholeAboveBar(aspect()) : wholeCity(aspect()));
        goal.current = view.current;
        draw();
      };
      make();
      remake = make;
      setStatus("ready");
    };
    start().catch(fail);

    const resized = new ResizeObserver(draw);
    resized.observe(canvas);
    const recolored = new MutationObserver(draw);
    recolored.observe(document.documentElement, { attributeFilter: ["class"] });
    // ほかのアプリを使っている間に端末が絵を捨てることがある。戻ったら描き直す
    const onLost = (event: Event) => {
      event.preventDefault();
      cancelAnimationFrame(frame.current);
      renderer.current?.stop();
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
    // ページを動かさずに、地図だけを近づける・遠ざける（React の onWheel では止められない）
    const onWheel = (e: WheelEvent) => {
      if (!view.current) return;
      e.preventDefault();
      halt();
      const at = { x: e.offsetX, y: e.offsetY };
      view.current = zoomedAt(view.current, Math.exp(e.deltaY * 0.0012), at);
      goal.current = view.current;
      redraw();
    };
    canvas.addEventListener("wheel", onWheel, { passive: false });
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);
    return () => {
      gone = true;
      renderer.current?.stop();
      renderer.current = undefined;
      window.clearTimeout(giveUp);
      cancelAnimationFrame(frame.current);
      resized.disconnect();
      recolored.disconnect();
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
    };
  }, [attempt, draw, redraw, halt, rings, viewOf]);

  /** 画面のその点の地面を動かさずに、離れ方を変える */
  const zoomedAt = (from: CityView, by: number, at: Point): CityView => {
    const canvas = canvasRef.current;
    if (!canvas) return from;
    const part = {
      x: at.x / canvas.clientWidth,
      y: at.y / canvas.clientHeight,
    };
    const under = groundUnder(from, aspect(), part);
    const next = clampView({ ...from, distance: from.distance * by });
    return follow(next, aspect(), under, part);
  };

  const moveTo = (to: CityView) => {
    const from = view.current;
    if (!from) return;
    const end = clampView(to);
    goal.current = end;
    halt();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      view.current = end;
      draw();
      return;
    }
    moving.current = true;
    let begin: number | undefined;
    const step = (now: number) => {
      begin ??= now;
      const t = Math.min(1, (now - begin) / MOVE_MS);
      view.current = between(from, end, 1 - (1 - t) ** 3);
      draw();
      if (t < 1) frame.current = requestAnimationFrame(step);
      else moving.current = false;
    };
    frame.current = requestAnimationFrame(step);
  };

  // 同じ文が続いても読み上げられるように、見えない空白を付けたり外したりする
  const announce = (text: string) =>
    setAnnouncement((last) => (last === text ? `${text}\u00a0` : text));

  /** 選んだ所を URL に残す（議案を見て「戻る」を押しても、同じ所が開くように） */
  const remember = (key: string) => {
    chosen.current = key;
    wandered.current = false;
    setChoice(key);
    const name = places.some((p) => p.id === key) ? PLACE_PARAM : WARD_PARAM;
    const query = key ? `?${new URLSearchParams({ [name]: key })}` : "";
    window.history.replaceState(null, "", window.location.pathname + query);
  };
  const go = (key: string) => {
    const to = viewOf(key);
    if (!to) return;
    remember(key);
    moveTo(to);
    const place = places.find((p) => p.id === key);
    announce(
      place
        ? `${place.ward}の${place.name}を見ています。議案は、絵のすぐあとのリンクで開けます`
        : `${key}を見ています`
    );
  };
  const turn = (step: number) => {
    if (!goal.current) return;
    const yaw = goal.current.yaw + step;
    moveTo({ ...goal.current, yaw });
    announce(`${seenFrom(yaw)}の空から見ています`);
  };
  const zoom = (by: number) => {
    if (!goal.current) return;
    // 全体を見ている間に「近づく」を押したら、選んである所へ寄る（自分で動かしたあとは、見ている所へ近づく）
    if (
      by < 1 &&
      goal.current.distance > WHOLE_DISTANCE &&
      choice &&
      !wandered.current
    ) {
      go(choice);
      return;
    }
    const distance = goal.current.distance * by;
    moveTo({ ...goal.current, distance });
    if (distance < NEAREST) announce("いちばん近い所です");
    else if (distance > FARTHEST) announce("いちばん遠い所です");
    else announce(by < 1 ? "近づきました" : "遠ざかりました");
  };
  const showAll = () => {
    remember("");
    moveTo(wholeCity(aspect()));
    announce("横浜市の全体を見ています");
  };

  const pointOf = (e: PointerEvent<HTMLCanvasElement>): Point => {
    const box = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - box.x, y: e.clientY - box.y };
  };
  const middle = () => {
    const all = [...fingers.current.values()];
    return {
      x: all.reduce((sum, p) => sum + p.x, 0) / all.length,
      y: all.reduce((sum, p) => sum + p.y, 0) / all.length,
    };
  };
  const partOf = (at: Point) => ({
    x: at.x / (canvasRef.current?.clientWidth || 1),
    y: at.y / (canvasRef.current?.clientHeight || 1),
  });
  /** 指が増えた・減ったとき、今の指の下の地面をつかみ直す */
  const grab = () => {
    grabbed.current =
      view.current && fingers.current.size > 0
        ? groundUnder(view.current, aspect(), partOf(middle()))
        : undefined;
  };

  const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!view.current || e.button > 2) return;
    halt();
    goal.current = view.current;
    e.currentTarget.setPointerCapture(e.pointerId);
    const at = pointOf(e);
    fingers.current.set(e.pointerId, at);
    pressed.current =
      fingers.current.size === 1 && e.button === 0
        ? { at, time: e.timeStamp }
        : undefined;
    grab();
  };
  const onPointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const last = fingers.current.get(e.pointerId);
    if (!last || !view.current || !grabbed.current) return;
    const at = pointOf(e);
    if (pressed.current) {
      const { x, y } = pressed.current.at;
      if (Math.hypot(at.x - x, at.y - y) < DRAG_THRESHOLD) return;
      pressed.current = undefined;
    }
    wandered.current = true;
    let next = view.current;
    const other = [...fingers.current].find(([id]) => id !== e.pointerId)?.[1];
    if (other) {
      const [before, after] = [last, at].map((p) => ({
        length: Math.hypot(p.x - other.x, p.y - other.y) || 1,
        turn: Math.atan2(p.y - other.y, p.x - other.x),
      }));
      const turned = ((after.turn - before.turn) * 180) / Math.PI;
      next = clampView({
        ...next,
        distance: (next.distance * before.length) / after.length,
        yaw: next.yaw + (((turned + 540) % 360) - 180),
      });
    } else if (e.buttons & 2 || e.shiftKey) {
      // マウスの右ボタンか Shift を押しながらで回す
      next = { ...next, yaw: next.yaw - (at.x - last.x) * 0.35 };
    }
    fingers.current.set(e.pointerId, at);
    const turning = !other && (e.buttons & 2 || e.shiftKey);
    view.current = turning
      ? next
      : follow(next, aspect(), grabbed.current, partOf(middle()));
    if (turning) grab();
    goal.current = view.current;
    redraw();
  };
  const onPointerEnd = (e: PointerEvent<HTMLCanvasElement>) => {
    fingers.current.delete(e.pointerId);
    const press = pressed.current;
    pressed.current = undefined;
    grab();
    if (
      e.type !== "pointerup" ||
      !press ||
      e.timeStamp - press.time > LONG_PRESS_MS
    ) {
      return;
    }
    const near = [...pinAt.current]
      .map(([id, p]) => ({
        id,
        // 札（印の上）を押しても選べるように
        away: Math.min(
          Math.hypot(p.x - press.at.x, p.y - press.at.y),
          pins.current.get(id)?.dataset.named === "true"
            ? Math.hypot((p.x - press.at.x) / 2, p.y - 32 - press.at.y)
            : Number.POSITIVE_INFINITY
        ),
      }))
      .sort((a, b) => a.away - b.away)[0];
    if (near && near.away < PIN_REACH) go(near.id);
  };

  /** キーボードの矢印で、画面の幅の 4 分の 1 ずつ動かす */
  const onKeyDown = (e: KeyboardEvent<HTMLCanvasElement>) => {
    const to = {
      ArrowLeft: { x: 0.25, y: 0.5, way: "左" },
      ArrowRight: { x: 0.75, y: 0.5, way: "右" },
      ArrowUp: { x: 0.5, y: 0.25, way: "奥" },
      ArrowDown: { x: 0.5, y: 0.75, way: "手前" },
    }[e.key];
    if (!to || !goal.current) return;
    e.preventDefault();
    wandered.current = true;
    moveTo({ ...goal.current, ...groundUnder(goal.current, aspect(), to) });
    announce(`${to.way}へ動きました`);
  };

  const controls = [
    { label: "近づく", icon: ZoomIn, onClick: () => zoom(1 / ZOOM_STEP) },
    { label: "遠ざかる", icon: ZoomOut, onClick: () => zoom(ZOOM_STEP) },
    { label: "左へ回す", icon: RotateCw, onClick: () => turn(TURN_STEP) },
    { label: "右へ回す", icon: RotateCcw, onClick: () => turn(-TURN_STEP) },
  ];
  const place = places.find((p) => p.id === choice);

  return (
    <div className="flex flex-col gap-3 print:hidden">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <label htmlFor="city-3d-select" className="shrink-0 text-base">
          <span>行きたい所を選ぶ</span>
        </label>
        <select
          id="city-3d-select"
          value={choice}
          disabled={status !== "ready"}
          onChange={(e) => (e.target.value ? go(e.target.value) : showAll())}
          className="h-12 min-w-0 flex-1 basis-44 rounded-2xl border border-input bg-white px-3 text-base"
        >
          <option value="">横浜市の全体</option>
          {wards.map(({ ward }) => (
            <optgroup key={ward} label={ward}>
              <option value={ward}>{`${ward}の全体`}</option>
              {places
                .filter((p) => p.ward === ward)
                .map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </div>
      <div
        ref={frameRef}
        tabIndex={-1}
        className="relative h-[min(52dvh,42rem)] md:h-[min(62dvh,42rem)] min-h-72 overflow-hidden rounded-xl border border-mirai-panel bg-mirai-surface-grouped"
      >
        {/* 一度止まった canvas は描き直せないので、読み直すたびに作り直す */}
        <canvas
          key={attempt}
          ref={canvasRef}
          role="img"
          aria-label="横浜市の全体の、土地と建物の立体の絵。矢印のキーと、下のボタンと、上の「行きたい所を選ぶ」で動かせます"
          tabIndex={0}
          onKeyDown={onKeyDown}
          className={`size-full cursor-grab touch-none select-none focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-primary-accent active:cursor-grabbing ${status === "ready" ? "" : "invisible"}`}
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
        />
        <div
          aria-hidden
          className={`pointer-events-none ${status === "ready" ? "" : "hidden"}`}
        >
          {places.map(({ id, name }) => (
            <span
              key={id}
              ref={(el) => {
                pins.current.set(id, el);
              }}
              className="group absolute size-0 data-[chosen=true]:z-10"
            >
              <span className="absolute top-0 hidden h-(--pole) w-0.5 -translate-x-1/2 bg-primary group-data-[chosen=true]:block" />
              <span className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-primary group-data-[chosen=true]:size-5" />
              <span className="absolute bottom-3 left-0 hidden -translate-x-1/2 whitespace-nowrap rounded-full bg-primary px-3 py-1 text-sm font-bold text-primary-foreground group-data-[named=true]:block">
                {name}
              </span>
            </span>
          ))}
          {/* 区の名前は、印に隠れないように上に重ねる */}
          {wards.map(({ ward }) => (
            <span
              key={ward}
              ref={(el) => {
                wardNames.current.set(ward, el);
              }}
              className="city-3d-ward absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-base font-bold"
            >
              {ward.replace(/区$/, "")}
            </span>
          ))}
          <div
            ref={northRef}
            className="absolute top-2 right-2 flex size-11 flex-col items-center justify-center rounded-full border border-mirai-panel bg-white text-xs font-bold leading-none"
          >
            <ArrowUp className="size-4" aria-hidden />
            <span>北</span>
          </div>
        </div>
        {status === "ready" && place && (
          // 場所を変えたら作り直す（ふりがなが付いた文字を React が書き換えないように）
          <div key={place.id} className="absolute inset-x-2 bottom-2 z-20">
            {place.bar}
          </div>
        )}
        {status !== "ready" && (
          <div
            key={status}
            role="status"
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center text-base"
          >
            {status === "waiting" ? (
              <span>市の全体を読み込んでいます</span>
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
      </div>
      {status === "ready" && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 large-font:sm:grid-cols-2 large-font:md:grid-cols-5">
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
          <Button
            variant="outline"
            className="col-span-2 h-12 px-2 sm:col-span-1 large-font:sm:col-span-2 large-font:md:col-span-1"
            onClick={showAll}
          >
            <Maximize aria-hidden />
            <span>全体に戻す</span>
          </Button>
        </div>
      )}
      <div role="status" className="sr-only">
        {announcement}
      </div>
    </div>
  );
}
