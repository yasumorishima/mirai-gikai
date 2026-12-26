"use client";

import {
  ArrowUp,
  ChevronRight,
  MapPin,
  Maximize,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import Link from "next/link";
import {
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { PRESS_CLASS, PRESS_SELECTED_CLASS } from "@/components/press-style";
import { Button } from "@/components/ui/button";
import { PLACE_PARAM, routes, WARD_PARAM } from "@/lib/routes";
import {
  TIMING_LABELS,
  TIMING_SHAPES,
  TimingMark,
} from "../../shared/components/timing-mark";
import {
  between,
  type CityView,
  clampView,
  FARTHEST,
  follow,
  groundUnder,
  type Meters,
  nearestAt,
  type Ring,
  readCity,
  wholeCity,
  withoutOverlap,
} from "../../shared/utils/city-scene";
import { clearOfPins } from "../../shared/utils/clear-of-pins";
import { seenFrom } from "../../shared/utils/place-scene";
import { TIMINGS, type Timing } from "../../shared/utils/place-timing";
import type { CityRenderer } from "../utils/city-renderer";

const MOVE_MS = 900;
const TURN_STEP = 30;
const COMPASS_STEP = 45;
const ZOOM_STEP = 1.6;
/** これより動いたら、押したのではなく動かしたとみなす（px） */
const DRAG_THRESHOLD = 6;
const LONG_PRESS_MS = 600;
/** 印から、この距離までを押したら、その印とみなす（px） */
const PIN_REACH = 26;
/** 近くで見るときの、印の高さ（m） */
const PIN_HEIGHT = 55;
/** 選んだ場所の印を、建物のいちばん高い所からこれだけ上げる（m）。棒で地面とつなぐ */
const PIN_ABOVE = 12;
/** これより離れているときだけ、区の名前を出す（m） */
const WARD_NAME_DISTANCE = 4500;
/** これより近づいたら、選んでいない場所の名前も出す（m） */
const PLACE_NAME_DISTANCE = 9000;
/** これより離れていたら、市の全体を見ているとみなす（m） */
const WHOLE_DISTANCE = 25000;
/** 端末が絵を捨てたあと、これだけ待っても戻らなければ「出せませんでした」にする */
const RESTORE_MS = 3000;

type CitySpots = Omit<CityPlace, "bar">[];
type Status = "waiting" | "ready" | "failed";
type Point = { x: number; y: number };
export type CityWard = { ward: string } & Meters & { distance: number };
export type CityPlace = {
  id: string;
  ward: string;
  name: string;
  /** 細かい形の、もとの点 */
  at: Meters;
  /** 札を立てて、見る所 */
  pin: Meters;
  /** 建物がよく見える向き */
  yaw: number;
  /** 選んだときの離れ方（m） */
  distance: number;
  /** 建物のいちばん高い所（m） */
  top: number;
  /** 建物ではなく、輪で示す場所か */
  ring: boolean;
  /** いちばん新しい議案 */
  billId: string;
  timing: Timing;
  /** 契約の期限を書いた文 */
  deadline: string;
  /** 選んだときに出す、その場所の議案。無ければ、議案へのリンクだけを出す */
  bar?: ReactNode;
};

async function loadCity() {
  const photo = new Image();
  photo.src = "/places/city/ground.webp";
  const [city, { createCityRenderer }, shapes] = await Promise.all([
    fetch("/places/city/city.bin").then(async (res) => {
      if (!res.ok) throw new Error(`市全体を読めません: ${res.status}`);
      return readCity(await res.arrayBuffer());
    }),
    import("../utils/city-renderer"),
    import("@/features/bills/shared/data/ward-shapes.json"),
    photo.decode(),
  ]);
  const rings = (shapes.default as { rings: Ring[] }[]).flatMap((s) => s.rings);
  return { city, photo, rings, create: createCityRenderer };
}

/**
 * 横浜市の全体の立体。1 本の指で動かし、2 本で広げる・縮める・回す。
 * 議案のページでは、その場所（home）から始める。縮めれば、そのまま市の全体まで見える。
 * 画面に入るまで、何も読み込まない。
 */
export function CityView3d({
  wards: givenWards,
  places,
  home,
  hint,
}: {
  wards: readonly CityWard[];
  places: readonly CityPlace[];
  /** 議案のページに出すときの、その議案の場所 */
  home?: string;
  /** 絵が出たときだけ、下に添える文 */
  hint?: ReactNode;
}) {
  // 「詳しく」などでページが読み直されても、場所が同じなら絵を作り直さない
  const wardsKey = JSON.stringify(givenWards);
  const spotsKey = JSON.stringify(places.map(({ bar, ...spot }) => spot));
  const wards = useMemo((): CityWard[] => JSON.parse(wardsKey), [wardsKey]);
  const spots = useMemo((): CitySpots => JSON.parse(spotsKey), [spotsKey]);
  const [status, setStatus] = useState<Status>("waiting");
  const [attempt, setAttempt] = useState(0);
  /** 選んだ区の名前か、場所の id */
  const [choice, setChoice] = useState("");
  const [announcement, setAnnouncement] = useState("");
  /** この分け方の場所だけを出す（無しは全部） */
  const [only, setOnly] = useState<Timing>();
  const onlyNow = useRef<Timing | undefined>(undefined);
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
  /** 1本の指を置いたときの見方。ページ送りに変わったら、ここへ戻す */
  const before = useRef<CityView | undefined>(undefined);
  const pressed = useRef<{ at: Point; time: number } | undefined>(undefined);

  const aspect = () => {
    const canvas = canvasRef.current;
    return canvas?.clientHeight ? canvas.clientWidth / canvas.clientHeight : 1;
  };

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const now = view.current;
    if (!renderer.current || !now || !canvas?.clientWidth) return;
    const spot = renderer.current.draw(
      now,
      goal.current,
      onlyNow.current,
      chosen.current
    );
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
    const highOf = (id: string, top: number) => {
      if (now.distance >= WARD_NAME_DISTANCE) return 0;
      return id === chosen.current ? top + PIN_ABOVE : PIN_HEIGHT;
    };
    for (const { id, pin: at, top, timing } of spots) {
      const p = onScreen(at, highOf(id, top));
      const pin = pins.current.get(id);
      if (!pin) continue;
      const left =
        !onlyNow.current || timing === onlyNow.current || id === chosen.current;
      const seen = left && inside(p);
      pin.style.display = seen ? "" : "none";
      if (!seen) continue;
      pinAt.current.set(id, p);
      pin.style.left = `${p.x}px`;
      pin.style.top = `${p.y}px`;
      const pole = onScreen(at, 0).y - p.y;
      pin.style.setProperty("--pole", `${Math.max(0, pole)}px`);
    }
    // 札は、選んだ場所 → 区の名前 → ほかの場所の順に置き、重なるものは出さない
    const named = spots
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
    // 離れて見るときは、区の名前が印を隠さないように、近くへずらす
    const clearLabels =
      now.distance > WHOLE_DISTANCE
        ? clearOfPins(
            wardLabels.map((l) => ({
              ...l,
              name: l.key.slice(0, -1),
              y: l.y + letter * 0.35,
            })),
            [...pinAt.current.values()],
            letter,
            letter * 0.5,
            // となりの区まで離れないように
            (label, middle) =>
              Math.hypot(
                middle.x - label.x,
                middle.y - (label.y - letter * 0.35)
              ) <
              letter * 1.4
          ).map((l) => ({ ...l, y: l.y - letter * 0.35 }))
        : wardLabels;
    const shown = new Map(
      withoutOverlap([
        // 右上の「北」の所には、札を置かない
        { key: "", x: width - 30, y: 30, width: 48, height: 48 },
        ...named.filter((n) => n.key === chosen.current),
        ...clearLabels,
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
    for (const { id } of spots) {
      const pin = pins.current.get(id);
      if (!pin) continue;
      pin.dataset.named = String(shown.has(id));
      pin.dataset.chosen = String(id === chosen.current);
    }
  }, [spots, wards]);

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
      const place = spots.find((p) => p.id === key);
      if (place)
        return { ...place.pin, distance: place.distance, yaw: place.yaw };
      const ward = wards.find((w) => w.ward === key);
      return ward && { x: ward.x, y: ward.y, distance: ward.distance, yaw: 0 };
    },
    [spots, wards]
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
      const { city, photo, rings, create } = await loadCity();
      if (gone) return;
      const params = new URLSearchParams(window.location.search);
      const asked =
        home ??
        [params.get(PLACE_PARAM), params.get(WARD_PARAM)].find(
          (key) => key && viewOf(key)
        ) ??
        "";
      const first = viewOf(asked);
      if (first && !view.current) {
        chosen.current = asked;
        setChoice(asked);
      }
      const make = () => {
        renderer.current = create(
          canvas,
          city,
          photo,
          rings,
          spots.map(({ id, at, ring, timing }) => ({
            id,
            ring,
            timing,
            ...at,
          })),
          redraw
        );
        // 移っている途中で絵が消えていたら、着く所から出す
        view.current = goal.current ?? first ?? wholeCity(aspect());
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
    const recolored = new MutationObserver(draw);
    recolored.observe(document.documentElement, { attributeFilter: ["class"] });
    // ほかのアプリを使っている間に端末が絵を捨てることがある。戻ったら描き直す
    const onLost = (event: Event) => {
      event.preventDefault();
      halt();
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
      // 議案のページでは、絵を押してからだけ。ページを送る途中で、地図が動かないように
      if (home && document.activeElement !== canvas) return;
      e.preventDefault();
      halt();
      const at = { x: e.offsetX, y: e.offsetY };
      view.current = zoomedAt(view.current, Math.exp(e.deltaY * 0.0012), at);
      goal.current = view.current;
      wandered.current = true;
      redraw();
    };
    // 2本の指で動かしている間に、ページが動かないように
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 1 && e.cancelable) e.preventDefault();
    };
    canvas.addEventListener("touchmove", onTouchMove, { passive: false });
    canvas.addEventListener("wheel", onWheel, { passive: false });
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);
    return () => {
      gone = true;
      renderer.current?.stop();
      renderer.current = undefined;
      window.clearTimeout(giveUp);
      halt();
      seen.disconnect();
      resized.disconnect();
      recolored.disconnect();
      canvas.removeEventListener("touchmove", onTouchMove);
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
    };
  }, [attempt, draw, redraw, halt, home, spots, viewOf]);

  /** 画面のその点の地面を動かさずに、離れ方を変える */
  const zoomedAt = (from: CityView, by: number, at: Point): CityView => {
    const canvas = canvasRef.current;
    if (!canvas) return from;
    const part = {
      x: at.x / canvas.clientWidth,
      y: at.y / canvas.clientHeight,
    };
    const under = groundUnder(from, aspect(), part);
    const next = clampView(
      { ...from, distance: from.distance * by },
      nearestAt(spots, from)
    );
    return follow(next, aspect(), under, part);
  };

  const moveTo = (to: CityView) => {
    const from = view.current;
    if (!from) return;
    const end = clampView(to, nearestAt(spots, to));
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
    if (home) return;
    const name = spots.some((p) => p.id === key) ? PLACE_PARAM : WARD_PARAM;
    const query = key ? `?${new URLSearchParams({ [name]: key })}` : "";
    window.history.replaceState(null, "", window.location.pathname + query);
  };
  const showOnly = (timing: Timing | undefined) => {
    onlyNow.current = timing;
    setOnly(timing);
  };
  const go = (key: string) => {
    const to = viewOf(key);
    if (!to) return;
    const picked = spots.find((p) => p.id === key);
    // 出していない場所を選んだら、全部を出す
    const released = only && picked && picked.timing !== only;
    if (released) showOnly(undefined);
    remember(key);
    moveTo(to);
    const place = spots.find((p) => p.id === key);
    announce(
      place
        ? `${released ? "しぼり込みをやめました。" : ""}${place.ward}の${place.name}を見ています。${key === home ? "" : "議案は、絵のすぐあとのリンクで開けます"}`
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
    if (distance < nearestAt(spots, goal.current))
      announce("いちばん近い所です");
    else if (distance > FARTHEST) announce("いちばん遠い所です");
    else announce(by < 1 ? "近づきました" : "遠ざかりました");
  };
  const showAll = () => {
    // 議案のページでは、縮めても、その議案の場所に印を付けておく
    remember(home ?? "");
    moveTo(wholeCity(aspect()));
    announce("横浜市の全体を見ています");
  };
  /** 色の説明を押したら、その場所だけを、市の全体で見せる。もう一度押すと全部に戻す */
  const pickTiming = (timing: Timing) => {
    const next = only === timing ? undefined : timing;
    showOnly(next);
    showAll();
    // 押した結果が見えるように、地図が切れていたら画面に入れる
    frameRef.current?.scrollIntoView({ block: "nearest" });
    const label = TIMINGS.find((t) => t.timing === next)?.label;
    announce(
      label
        ? `${label}${spots.filter((p) => p.timing === next).length}か所にしぼりました`
        : `${spots.length}か所を全部出しました`
    );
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
    before.current = fingers.current.size === 1 ? view.current : undefined;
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
      next = clampView(
        {
          ...next,
          distance: (next.distance * before.length) / after.length,
          yaw: next.yaw + (((turned + 540) % 360) - 180),
        },
        nearestAt(spots, next)
      );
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
    if (e.type === "pointercancel" && before.current) {
      view.current = before.current;
      goal.current = view.current;
      redraw();
    }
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

  /** キーボードの矢印で、画面の幅の 4 分の 1 ずつ動かす。Shift と左右で回す */
  const onKeyDown = (e: KeyboardEvent<HTMLCanvasElement>) => {
    const to = {
      ArrowLeft: { x: 0.25, y: 0.5, way: "左" },
      ArrowRight: { x: 0.75, y: 0.5, way: "右" },
      ArrowUp: { x: 0.5, y: 0.25, way: "奥" },
      ArrowDown: { x: 0.5, y: 0.75, way: "手前" },
    }[e.key];
    if (!to || !goal.current) return;
    e.preventDefault();
    if (e.shiftKey && to.y === 0.5) {
      turn(to.x < 0.5 ? TURN_STEP : -TURN_STEP);
      return;
    }
    wandered.current = true;
    moveTo({ ...goal.current, ...groundUnder(goal.current, aspect(), to) });
    announce(`${to.way}へ動きました`);
  };

  const controls = [
    { label: "近づく", icon: ZoomIn, onClick: () => zoom(1 / ZOOM_STEP) },
    { label: "遠ざかる", icon: ZoomOut, onClick: () => zoom(ZOOM_STEP) },
    ...(home
      ? [{ label: "この場所", icon: MapPin, onClick: () => go(home) }]
      : []),
    { label: "市の全体", icon: Maximize, onClick: showAll },
  ];
  const place = places.find((p) => p.id === choice);
  const homeName = places.find((p) => p.id === home)?.name;

  return (
    <div className="flex flex-col gap-3 print:hidden">
      {!home && (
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
      )}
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
          aria-label={`${homeName ? `${homeName}と、` : ""}横浜市の全体の、土地と建物の立体の絵。矢印のキーと、下のボタンで動かせます。Shift と左右の矢印で回ります`}
          tabIndex={0}
          onKeyDown={onKeyDown}
          className={`size-full cursor-grab ${home ? "touch-pan-y" : "touch-none"} select-none focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-primary-accent active:cursor-grabbing ${status === "ready" ? "" : "invisible"}`}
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
          {places.map(({ id, name, timing }) => (
            <span
              key={id}
              ref={(el) => {
                pins.current.set(id, el);
              }}
              className="group absolute size-0 data-[chosen=true]:z-10"
            >
              <span
                className={`absolute top-0 hidden h-(--pole) w-0.5 -translate-x-1/2 group-data-[chosen=true]:block ${TIMING_LABELS[timing]}`}
              />
              <span
                className={`absolute size-3 -translate-x-1/2 -translate-y-1/2 border-2 border-white forced-color-adjust-none group-data-[chosen=true]:size-5 ${TIMING_SHAPES[timing]}`}
              />
              <span
                className={`absolute bottom-3 left-0 hidden -translate-x-1/2 whitespace-nowrap rounded-full px-3 py-1 text-sm font-bold text-primary-foreground group-data-[named=true]:block ${TIMING_LABELS[timing]}`}
              >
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
        </div>
        {status === "ready" && (
          <Button
            variant="outline"
            aria-label="地図の向きを45度回す"
            onClick={() => turn(COMPASS_STEP)}
            className="absolute top-2 right-2 z-20 size-11 rounded-full p-0"
          >
            <div
              ref={northRef}
              aria-hidden
              className="flex flex-col items-center text-xs font-bold leading-none"
            >
              <ArrowUp className="size-4" aria-hidden />
              <span>北</span>
            </div>
          </Button>
        )}
        {status === "ready" && place && place.id !== home && (
          // 場所を変えたら作り直す（ふりがなが付いた文字を React が書き換えないように）
          <div key={place.id} className="absolute inset-x-2 bottom-2 z-20">
            {place.bar ?? (
              <Link
                href={routes.placeOfBill(place.billId)}
                className={`flex min-h-12 items-center justify-between gap-2 rounded-xl px-4 py-2 text-base font-bold ${PRESS_CLASS}`}
              >
                <span className="flex min-w-0 flex-1 flex-col">
                  <span>{`${place.name}の議案を見る`}</span>
                  <span className="flex items-center gap-1.5 text-sm font-normal">
                    <TimingMark timing={place.timing} />
                    <span>{place.deadline}</span>
                  </span>
                </span>
                <ChevronRight
                  className="size-5 shrink-0 text-primary-accent"
                  aria-hidden
                />
              </Link>
            )}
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
        <div
          className={`grid gap-2 ${home ? "grid-cols-2 sm:grid-cols-4 large-font:sm:max-md:grid-cols-2" : "grid-cols-3 large-font:max-[379px]:grid-cols-2"} big-text:grid-cols-1`}
        >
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
      {status === "ready" && (
        <div className="flex flex-col gap-2 rounded-2xl border border-mirai-panel bg-white p-3">
          <div className="text-base font-bold">
            色の意味（押すと、しぼれます）
          </div>
          <div className="grid gap-2 md:grid-cols-2">
            {TIMINGS.filter(({ timing }) =>
              places.some((p) => p.timing === timing)
            ).map(({ timing, label }) => (
              <Button
                key={timing}
                variant="outline"
                aria-pressed={only === timing}
                onClick={() => pickTiming(timing)}
                className={`h-auto min-h-11 justify-start whitespace-normal px-3 py-1.5 text-left ${only === timing ? PRESS_SELECTED_CLASS : ""}`}
              >
                <TimingMark timing={timing} />
                <span className="flex-1">{label}</span>
                <span className="shrink-0">
                  {`${places.filter((p) => p.timing === timing).length}か所`}
                </span>
              </Button>
            ))}
          </div>
          <div className="text-sm">
            工事などの契約の、市会の議案や報告に書かれた期限で分けています。工事が終わったかどうかは分かりません。
          </div>
        </div>
      )}
      {status === "ready" && hint}
      <div role="status" className="sr-only">
        {announcement}
      </div>
    </div>
  );
}
