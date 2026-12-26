import {
  BUILDING_BYTES,
  buildBorders,
  buildGround,
  buildPatch,
  type CityModel,
  type CityView,
  CLOSE_REACH,
  cityMatrix,
  closeSpot,
  DETAIL_DISTANCE,
  DETAIL_TILES,
  groundHeight,
  groundsOf,
  heightScale,
  MAX_HEIGHT,
  MAX_SIDE,
  type Meters,
  project,
  type Ring,
  shadesOf,
  tilesInView,
} from "../../shared/utils/city-scene";
import {
  buildMesh,
  COVER_REACH,
  COVER_SIZE,
  coverOf,
  GROUND_REACH,
  isPlaceModel,
  toRgb,
} from "../../shared/utils/place-scene";
import { TIMINGS, type Timing } from "../../shared/utils/place-timing";
import { link } from "./webgl";

/** 市の端の、板の底（m） */
const BOTTOM = -60;
/** 読んだ小さい建物の升目を、これだけ残しておく（端末の記憶を使いすぎないため） */
const KEEP_TILES = 40;
/** 読んだ細かい形を、これだけ残しておく */
const KEEP_SPOTS = 4;
/** 読めなかった升目を、もう一度読むまでの間 */
const RETRY_MS = 5000;
/** 箱 1 つの面の数（底は見えないので描かない） */
const BOX_POINTS = 30;

const VIEW = `#version 300 es
precision highp float;
uniform mat4 matrix;
uniform vec2 center;
uniform float rise;`;

const BUILDING_VERTEX = `${VIEW}
uniform vec2 origin;
// 細かい形に替える所（市の中の m と、範囲。無いときは 0）と、細かい形の建物がある升目
uniform vec3 close;
uniform sampler2D cover;
in vec3 corner, facing;
in vec2 place;
in float shade;
in vec4 size;
in float ground;
out vec3 normal;
out float high, up, marked, mark;
void main() {
  float code = floor(size.z * 255.0 + 0.5);
  marked = mod(code, 2.0);
  mark = shade;
  float turn = floor(code / 2.0) / 128.0 * 3.14159265;
  mat2 spin = mat2(cos(turn), sin(turn), -sin(turn), cos(turn));
  vec2 side = size.xy * size.xy * ${MAX_SIDE.toFixed(1)};
  high = size.w * size.w * ${MAX_HEIGHT.toFixed(1)};
  up = corner.z;
  normal = vec3(spin * facing.xy, facing.z);
  // 坂の下の側が浮かないように、足元を少し埋める
  float z = corner.z > 0.5 ? ground + high : ground - 5.0;
  vec2 middle = origin + place * 0.5;
  // 細かい形に替えた建物の箱は描かない
  vec2 inCover = (middle - close.xy) / max(close.z * 2.0, 1.0) + 0.5;
  if (close.z > 0.0 && inCover == clamp(inCover, 0.0, 1.0) && texture(cover, inCover).r > 0.5) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  gl_Position = matrix * vec4(origin - center + place * 0.5 + spin * (corner.xy * side), z * rise, 1.0);
}`;
const BUILDING_FRAGMENT = `#version 300 es
precision mediump float;
uniform vec3 color, markColors[3];
in vec3 normal;
in float high, up, marked, mark;
out vec4 result;
void main() {
  float light = 0.58 + 0.30 * max(dot(normal, normalize(vec3(-0.45, -0.6, 0.75))), 0.0) + 0.16 * normal.z;
  light *= mix(0.78, 1.0, up);
  light *= mix(0.93, 1.05, smoothstep(6.0, 60.0, high));
  result = vec4((marked > 0.5 ? markColors[int(mark + 0.5)] : color) * light, 1.0);
}`;
const GROUND_VERTEX = `${VIEW}
uniform vec4 photoArea;
in vec3 point;
out vec2 spot;
out vec3 at;
void main() {
  spot = vec2((point.x - photoArea.x) / photoArea.z, (photoArea.y - point.y) / photoArea.w);
  at = vec3(point.xy - center, point.z * 4.0);
  gl_Position = matrix * vec4(point.xy - center, point.z * rise, 1.0);
}`;
const GROUND_FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D photo;
uniform vec3 color;
uniform float mixing;
in vec2 spot;
in vec3 at;
out vec4 result;
void main() {
  vec4 ground = texture(photo, spot);
  if (ground.a < 0.5) discard;
  vec3 n = normalize(cross(dFdx(at), dFdy(at)));
  float light = 0.82 + 0.30 * dot(n, normalize(vec3(-0.45, -0.6, 0.75)));
  result = vec4(mix(ground.rgb, color, mixing) * light, 1.0);
}`;
const PLAIN_VERTEX = `${VIEW}
uniform float lift;
in vec3 point;
void main() {
  gl_Position = matrix * vec4(point.xy - center, point.z * rise, 1.0);
  gl_Position.z -= lift * gl_Position.w;
}`;
const PLAIN_FRAGMENT = `#version 300 es
precision mediump float;
uniform vec3 color;
uniform float strength;
out vec4 result;
void main() { result = vec4(color, strength); }`;

/** 議案の場所のまわりの、細かい形と写真。位置は、場所の真ん中からの m */
const CLOSE_VERTEX = `${VIEW}
uniform vec2 spot;
uniform float lift;
in vec3 point, facing;
out vec3 at, normal;
void main() {
  at = point;
  normal = facing;
  gl_Position = matrix * vec4(spot - center + point.xy, point.z * rise, 1.0);
  gl_Position.z -= lift * gl_Position.w;
}`;
const CLOSE_FRAGMENT = `#version 300 es
precision mediump float;
uniform vec3 color;
in vec3 at, normal;
out vec4 result;
void main() {
  vec3 n = normalize(normal);
  float light = 0.60 + 0.30 * max(dot(n, normalize(vec3(-0.45, -0.6, 0.75))), 0.0) + 0.14 * max(n.z, 0.0);
  result = vec4(color * light, 1.0);
}`;
const PATCH_FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D photo, wide;
uniform vec3 color;
uniform vec2 spot;
uniform vec4 photoArea;
in vec3 at, normal;
out vec4 result;
void main() {
  // 市の外（海など）には敷かない
  vec2 inCity = vec2((spot.x + at.x - photoArea.x) / photoArea.z, (photoArea.y - spot.y - at.y) / photoArea.w);
  if (texture(wide, inCity).a < 0.5) discard;
  vec3 ground = texture(photo, vec2(at.x, -at.y) / ${(GROUND_REACH * 2).toFixed(1)} + 0.5).rgb;
  // 端は、まわりの粗い写真になじませる
  result = vec4(mix(ground, color, 0.28), 1.0 - smoothstep(190.0, 255.0, length(at.xy)));
}`;

const COLORS = {
  sky: "--mirai-place-sky",
  ground: "--mirai-place-ground",
  around: "--mirai-place-around",
  ahead: "--mirai-place-ahead",
  past: "--mirai-place-past",
  none: "--mirai-place-none",
  border: "--mirai-city-border",
  edge: "--mirai-city-edge",
  line: "--mirai-place-line",
} as const;

/** 底の無い箱（1 辺 1）。corner と facing を交ぜて並べる */
function boxOf() {
  const quads = [
    [
      [-1, -1, 1],
      [1, -1, 1],
      [1, 1, 1],
      [-1, 1, 1],
      [0, 0, 1],
    ],
    [
      [-1, -1, 0],
      [1, -1, 0],
      [1, -1, 1],
      [-1, -1, 1],
      [0, -1, 0],
    ],
    [
      [1, -1, 0],
      [1, 1, 0],
      [1, 1, 1],
      [1, -1, 1],
      [1, 0, 0],
    ],
    [
      [1, 1, 0],
      [-1, 1, 0],
      [-1, 1, 1],
      [1, 1, 1],
      [0, 1, 0],
    ],
    [
      [-1, 1, 0],
      [-1, -1, 0],
      [-1, -1, 1],
      [-1, 1, 1],
      [-1, 0, 0],
    ],
  ];
  return new Float32Array(
    quads.flatMap(([a, b, c, d, n]) =>
      [a, b, c, a, c, d].flatMap(([x, y, z]) => [x / 2, y / 2, z, ...n])
    )
  );
}

/** 近づいたら細かく見せる、議案の場所 */
export type CitySpot = Meters & {
  id: string;
  /** 建物ではなく、輪で示す場所か */
  ring: boolean;
  timing: Timing;
};

/** 塗り分けの番号の順 */
const SHADES = TIMINGS.map(({ timing }) => timing);

async function readSpot(id: string) {
  const photo = new Image();
  photo.src = `/places/${id}.jpg`;
  const [model] = await Promise.all([
    fetch(`/places/${id}.json`).then((res): Promise<unknown> => {
      if (!res.ok) throw new Error(`立体のデータを読めません: ${res.status}`);
      return res.json();
    }),
    photo.decode(),
  ]);
  if (!isPlaceModel(model)) throw new Error("立体のデータの形がちがいます");
  return { model, photo };
}

/** canvas に、横浜市の全体を描く。使えない端末では Error を投げる */
export function createCityRenderer(
  canvas: HTMLCanvasElement,
  city: CityModel,
  photo: TexImageSource,
  rings: readonly Ring[],
  spots: readonly CitySpot[],
  /** 近くの細かい形を読み終えたとき（描き直す） */
  onLoaded: () => void
) {
  const gl = canvas.getContext("webgl2", {
    antialias: true,
    // 重ねた写真の端から、ページの地の色が透けないように
    alpha: false,
  });
  if (!gl) throw new Error("この端末では WebGL2 を使えません");
  const buildings = link(gl, BUILDING_VERTEX, BUILDING_FRAGMENT);
  const ground = link(gl, GROUND_VERTEX, GROUND_FRAGMENT);
  const plain = link(gl, PLAIN_VERTEX, PLAIN_FRAGMENT);
  const shapes = link(gl, CLOSE_VERTEX, CLOSE_FRAGMENT);
  const patch = link(gl, CLOSE_VERTEX, PATCH_FRAGMENT);
  const edges = link(gl, CLOSE_VERTEX, PLAIN_FRAGMENT);

  /** やめるときに片付けるもの */
  const buffers = new Set<WebGLBuffer>();
  const textures = new Set<WebGLTexture>();
  const dropBuffer = (buffer: WebGLBuffer) => {
    buffers.delete(buffer);
    gl.deleteBuffer(buffer);
  };
  const dropTexture = (texture: WebGLTexture) => {
    textures.delete(texture);
    gl.deleteTexture(texture);
  };
  const upload = (data: ArrayBufferView, kind: number = gl.ARRAY_BUFFER) => {
    const buffer = gl.createBuffer();
    buffers.add(buffer);
    gl.bindBuffer(kind, buffer);
    gl.bufferData(kind, data, gl.STATIC_DRAW);
    return buffer;
  };
  type Block = {
    places: WebGLBuffer;
    grounds: WebGLBuffer;
    shades: WebGLBuffer;
    count: number;
  };
  // 輪の場所には、色を付ける箱が無い
  const owners = spots
    .filter(({ ring }) => !ring)
    .map(({ x, y, timing }) => ({ x, y, shade: SHADES.indexOf(timing) }));
  const toBlock = (data: Uint8Array): Block => ({
    places: upload(data),
    grounds: upload(groundsOf(city.ground, data)),
    shades: upload(shadesOf(city.ground, data, owners)),
    count: data.length / BUILDING_BYTES,
  });

  const box = upload(boxOf());
  const large = toBlock(city.buildings);
  const floor = buildGround(city.ground);
  const floorPoints = upload(floor.points);
  const floorFaces = upload(floor.faces, gl.ELEMENT_ARRAY_BUFFER);
  const border = buildBorders(rings, city.ground, BOTTOM);
  const borderLines = upload(border.lines);
  const borderWalls = upload(border.walls);

  const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
  const toTexture = (image: TexImageSource) => {
    const texture = gl.createTexture();
    textures.add(texture);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    const set = (name: number, value: number) =>
      gl.texParameteri(gl.TEXTURE_2D, name, value);
    set(gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    set(gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    set(gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (sharp) set(sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return texture;
  };
  const wide = toTexture(photo);
  const toCover = (data: Uint8Array) => {
    const texture = gl.createTexture();
    textures.add(texture);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.R8,
      COVER_SIZE,
      COVER_SIZE,
      0,
      gl.RED,
      gl.UNSIGNED_BYTE,
      data
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    return texture;
  };
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  /** 読んだ（読んでいる間は undefined の）小さい建物。使った順 */
  const small = new Map<string, Block | undefined>();
  let gone = false;
  const load = async (key: string) => {
    small.set(key, undefined);
    try {
      const res = await fetch(`/places/city/${key}.bin`);
      if (!res.ok) throw new Error(`建物のデータを読めません: ${res.status}`);
      const data = new Uint8Array(await res.arrayBuffer());
      if (gone) return;
      if (data.length % BUILDING_BYTES) throw new Error("データが切れています");
      small.set(key, toBlock(data));
      onLoaded();
    } catch (error) {
      // 大きい建物は出ているので、少し待ってからもう一度読む
      console.error(error);
      window.setTimeout(() => {
        if (gone) return;
        small.delete(key);
        onLoaded();
      }, RETRY_MS);
    }
  };

  /** 読んだ（読んでいる間は undefined の）細かい形。使った順 */
  const close = new Map<string, ReturnType<typeof toClose> | undefined>();
  const toClose = (
    { ring, x, y }: CitySpot,
    { model, photo }: Awaited<ReturnType<typeof readSpot>>
  ) => {
    const at = { x, y };
    const groundAt = (east: number, north: number) =>
      groundHeight(city.ground, { x: x + east, y: y + north });
    const [around, place] = [
      buildMesh(model.around, { groundAt, reach: CLOSE_REACH }),
      buildMesh(model.place, { groundAt, reach: 1000, drape: ring }),
    ].map((mesh) => ({
      points: upload(mesh.points),
      normals: upload(mesh.normals),
      lines: upload(mesh.lines),
      count: mesh.points.length / 3,
      ends: mesh.lines.length / 3,
    }));
    const floor = buildPatch(city.ground, at, GROUND_REACH);
    return {
      around,
      place,
      floor: upload(floor),
      size: floor.length / 3,
      photo: toTexture(photo),
      cover: toCover(
        coverOf([
          { shape: model.around, reach: CLOSE_REACH },
          // 輪は建物ではないので、下の箱は消さない
          ...(ring ? [] : [{ shape: model.place, reach: 1000 }]),
        ])
      ),
    };
  };
  const loadClose = async (spot: CitySpot) => {
    close.set(spot.id, undefined);
    try {
      const read = await readSpot(spot.id);
      if (gone) return;
      close.set(spot.id, toClose(spot, read));
      for (const [id, old] of close) {
        if (close.size <= KEEP_SPOTS) break;
        if (!old || id === spot.id) continue;
        for (const { points, normals, lines } of [old.around, old.place]) {
          for (const buffer of [points, normals, lines]) {
            dropBuffer(buffer);
          }
        }
        dropBuffer(old.floor);
        dropTexture(old.photo);
        dropTexture(old.cover);
        close.delete(id);
      }
      onLoaded();
    } catch (error) {
      // 箱の形は出ているので、少し待ってからもう一度読む
      console.error(error);
      window.setTimeout(() => {
        if (gone) return;
        close.delete(spot.id);
        onLoaded();
      }, RETRY_MS);
    }
  };
  const forget = (shown: ReadonlySet<string>) => {
    for (const [key, block] of small) {
      if (small.size <= KEEP_TILES) return;
      if (!block || shown.has(key)) continue;
      dropBuffer(block.places);
      dropBuffer(block.grounds);
      dropBuffer(block.shades);
      small.delete(key);
    }
  };

  const attribute = (
    program: WebGLProgram,
    name: string,
    buffer: WebGLBuffer | null,
    [length, type, normalized, stride, offset]: [
      number,
      number,
      boolean,
      number,
      number,
    ],
    every = 0
  ) => {
    const spot = gl.getAttribLocation(program, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(spot);
    gl.vertexAttribPointer(spot, length, type, normalized, stride, offset);
    gl.vertexAttribDivisor(spot, every);
  };

  return {
    /**
     * 描いて、市の中の位置を画面の位置（左上からの割合）にする関数を返す。
     * goal は移っている先。通り道の分は読まず、着く所の分だけ読む。
     * only を渡すと、その分け方の場所だけに色を付ける（keep の場所は、いつも色を付ける）
     */
    draw(view: CityView, goal: CityView = view, only?: Timing, keep?: string) {
      const style = getComputedStyle(canvas);
      const color = (name: keyof typeof COLORS) =>
        toRgb(style.getPropertyValue(COLORS[name]));
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
      const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      const aspect = width / height;
      const rise = heightScale(view.distance);
      const matrix = cityMatrix(
        view,
        groundHeight(city.ground, view) * rise,
        aspect
      );

      gl.viewport(0, 0, width, height);
      gl.clearColor(...color("sky"), 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const start = (program: WebGLProgram, name: keyof typeof COLORS) => {
        // biome-ignore lint/correctness/useHookAtTopLevel: WebGL の命令で、React の hook ではない
        gl.useProgram(program);
        // 前の描き方の「1 棟ごとに進む」が残らないように
        for (let i = 0; i < 6; i++) {
          gl.disableVertexAttribArray(i);
          gl.vertexAttribDivisor(i, 0);
        }
        const spot = (key: string) => gl.getUniformLocation(program, key);
        gl.uniformMatrix4fv(spot("matrix"), false, matrix);
        gl.uniform2f(spot("center"), view.x, view.y);
        gl.uniform1f(spot("rise"), rise);
        gl.uniform3fv(spot("color"), color(name));
        return spot;
      };

      gl.disable(gl.BLEND);
      const flat: [number, number, boolean, number, number] = [
        3,
        gl.FLOAT,
        false,
        0,
        0,
      ];
      const near = closeSpot(spots, view);
      const detail = near && close.get(near.id);
      if (near && detail) {
        // 使った順に並べ直す
        close.delete(near.id);
        close.set(near.id, detail);
      }
      const next = closeSpot(spots, goal);
      if (next && !close.has(next.id)) loadClose(next);

      gl.bindTexture(gl.TEXTURE_2D, wide);
      const onGround = start(ground, "ground");
      const { x, y, columns, rows } = city.ground;
      // 写真は市の範囲ちょうど（地面の升目は、それより少し広い）
      const photoArea = [x, 15812, 23625, 31066] as const;
      gl.uniform4f(onGround("photoArea"), ...photoArea);
      // 近づくと写真がぼやけるので、建物が目立つように淡くする
      gl.uniform1f(
        onGround("mixing"),
        view.distance < DETAIL_DISTANCE ? 0.42 : 0.22
      );
      attribute(ground, "point", floorPoints, flat);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, floorFaces);
      gl.drawElements(
        gl.TRIANGLES,
        (columns - 1) * (rows - 1) * 6,
        gl.UNSIGNED_INT,
        0
      );

      if (near && detail) {
        // 地面の上に、はっきりした写真を重ねる
        gl.enable(gl.BLEND);
        gl.disable(gl.DEPTH_TEST);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, wide);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, detail.photo);
        const onPatch = start(patch, "ground");
        gl.uniform1i(onPatch("wide"), 1);
        gl.uniform4f(onPatch("photoArea"), ...photoArea);
        gl.uniform2f(onPatch("spot"), near.x, near.y);
        attribute(patch, "point", detail.floor, flat);
        gl.drawArrays(gl.TRIANGLES, 0, detail.size);
        gl.enable(gl.DEPTH_TEST);
        gl.disable(gl.BLEND);
      }

      const onWall = start(plain, "edge");
      gl.uniform1f(onWall("strength"), 1);
      gl.uniform1f(onWall("lift"), -0.0004);
      gl.disable(gl.CULL_FACE);
      attribute(plain, "point", borderWalls, flat);
      gl.drawArrays(gl.TRIANGLES, 0, border.walls.length / 3);
      gl.enable(gl.CULL_FACE);

      gl.enable(gl.BLEND);
      const onLine = start(plain, "border");
      gl.uniform1f(onLine("strength"), 0.85);
      gl.uniform1f(onLine("lift"), 0.002);
      attribute(plain, "point", borderLines, flat);
      gl.drawArrays(gl.LINES, 0, border.lines.length / 3);
      gl.disable(gl.BLEND);

      if (near && detail) {
        // 面の表裏がそろっていない形もあるので、両側を描く
        gl.disable(gl.CULL_FACE);
        for (const [shape, name] of [
          [detail.around, "around"],
          [
            detail.place,
            only && only !== near.timing && near.id !== keep
              ? "around"
              : near.timing,
          ],
        ] as const) {
          const onShape = start(shapes, name);
          gl.uniform2f(onShape("spot"), near.x, near.y);
          attribute(shapes, "point", shape.points, flat);
          attribute(shapes, "facing", shape.normals, flat);
          gl.drawArrays(gl.TRIANGLES, 0, shape.count);
        }
        gl.enable(gl.CULL_FACE);
        gl.enable(gl.BLEND);
        const onEdge = start(edges, "line");
        gl.uniform2f(onEdge("spot"), near.x, near.y);
        gl.uniform1f(onEdge("lift"), 0.0006);
        // 離れるほど線がつぶれるので、薄くする
        gl.uniform1f(
          onEdge("strength"),
          0.42 * Math.min(1, 500 / view.distance)
        );
        for (const shape of [detail.around, detail.place]) {
          attribute(edges, "point", shape.lines, flat);
          gl.drawArrays(gl.LINES, 0, shape.ends);
        }
        gl.disable(gl.BLEND);
      }

      if (detail) gl.bindTexture(gl.TEXTURE_2D, detail.cover);
      const onBuilding = start(buildings, "around");
      gl.uniform3f(
        onBuilding("close"),
        near?.x ?? 0,
        near?.y ?? 0,
        detail ? COVER_REACH : 0
      );
      gl.uniform2f(onBuilding("origin"), x, y);
      gl.uniform3fv(
        onBuilding("markColors"),
        SHADES.flatMap((timing) =>
          color(only && only !== timing ? "around" : timing)
        )
      );
      attribute(buildings, "corner", box, [3, gl.FLOAT, false, 24, 0]);
      attribute(buildings, "facing", box, [3, gl.FLOAT, false, 24, 12]);
      const drawBlock = (block: Block, first: number, count: number) => {
        if (count === 0) return;
        const at = first * BUILDING_BYTES;
        const [short, byte] = [gl.UNSIGNED_SHORT, gl.UNSIGNED_BYTE];
        attribute(
          buildings,
          "place",
          block.places,
          [2, short, false, 8, at],
          1
        );
        attribute(
          buildings,
          "size",
          block.places,
          [4, byte, true, 8, at + 4],
          1
        );
        attribute(
          buildings,
          "ground",
          block.grounds,
          [1, gl.FLOAT, false, 4, first * 4],
          1
        );
        attribute(
          buildings,
          "shade",
          block.shades,
          [1, byte, false, 1, first],
          1
        );
        gl.drawArraysInstanced(gl.TRIANGLES, 0, BOX_POINTS, count);
      };
      const shown = tilesInView(city.tiles, view, aspect);
      for (const tile of shown) drawBlock(large, tile.start, tile.count);
      if (view.distance < DETAIL_DISTANCE) {
        for (const tile of shown.slice(0, DETAIL_TILES)) {
          if (tile.small === 0) continue;
          const block = small.get(tile.key);
          if (block) {
            // 使った順に並べ直す
            small.delete(tile.key);
            small.set(tile.key, block);
            drawBlock(block, 0, block.count);
          }
        }
      }
      if (goal.distance < DETAIL_DISTANCE) {
        const wanted = tilesInView(city.tiles, goal, aspect);
        for (const tile of wanted.slice(0, DETAIL_TILES)) {
          if (tile.small > 0 && !small.has(tile.key)) load(tile.key);
        }
        forget(new Set([...shown, ...wanted].map((t) => t.key)));
      }
      return (at: Meters, high = 0) =>
        project(matrix, [
          at.x - view.x,
          at.y - view.y,
          (groundHeight(city.ground, at) + high) * rise,
        ]);
    },
    stop() {
      gone = true;
      // 同じ canvas で作り直すことがあるので、端末のメモリーを空けておく
      for (const buffer of buffers) gl.deleteBuffer(buffer);
      for (const texture of textures) gl.deleteTexture(texture);
      for (const program of [buildings, ground, plain, shapes, patch, edges]) {
        gl.deleteProgram(program);
      }
    },
  };
}

export type CityRenderer = ReturnType<typeof createCityRenderer>;
