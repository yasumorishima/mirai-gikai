import {
  BUILDING_BYTES,
  buildBorders,
  buildGround,
  type CityModel,
  type CityView,
  cityMatrix,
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
  tilesInView,
} from "../../shared/utils/city-scene";
import { toRgb } from "../../shared/utils/place-scene";
import { link } from "./webgl";

/** 市の端の、板の底（m） */
const BOTTOM = -60;
/** 読んだ小さい建物の升目を、これだけ残しておく（端末の記憶を使いすぎないため） */
const KEEP_TILES = 40;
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
in vec3 corner, facing;
in vec2 place;
in vec4 size;
in float ground;
out vec3 normal;
out float high, up, marked;
void main() {
  float code = floor(size.z * 255.0 + 0.5);
  marked = mod(code, 2.0);
  float turn = floor(code / 2.0) / 128.0 * 3.14159265;
  mat2 spin = mat2(cos(turn), sin(turn), -sin(turn), cos(turn));
  vec2 side = size.xy * size.xy * ${MAX_SIDE.toFixed(1)};
  high = size.w * size.w * ${MAX_HEIGHT.toFixed(1)};
  up = corner.z;
  normal = vec3(spin * facing.xy, facing.z);
  // 坂の下の側が浮かないように、足元を少し埋める
  float z = corner.z > 0.5 ? ground + high : ground - 5.0;
  gl_Position = matrix * vec4(origin - center + place * 0.5 + spin * (corner.xy * side), z * rise, 1.0);
}`;
const BUILDING_FRAGMENT = `#version 300 es
precision mediump float;
uniform vec3 color, markColor;
in vec3 normal;
in float high, up, marked;
out vec4 result;
void main() {
  float light = 0.58 + 0.30 * max(dot(normal, normalize(vec3(-0.45, -0.6, 0.75))), 0.0) + 0.16 * normal.z;
  light *= mix(0.78, 1.0, up);
  light *= mix(0.93, 1.05, smoothstep(6.0, 60.0, high));
  result = vec4((marked > 0.5 ? markColor : color) * light, 1.0);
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

const COLORS = {
  sky: "--mirai-place-sky",
  ground: "--mirai-place-ground",
  around: "--mirai-place-around",
  place: "--mirai-place-building",
  border: "--mirai-city-border",
  edge: "--mirai-city-edge",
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

/** canvas に、横浜市の全体を描く。使えない端末では Error を投げる */
export function createCityRenderer(
  canvas: HTMLCanvasElement,
  city: CityModel,
  photo: TexImageSource,
  rings: readonly Ring[],
  /** 小さい建物を読み終えたとき（描き直す） */
  onLoaded: () => void
) {
  const gl = canvas.getContext("webgl2", { antialias: true });
  if (!gl) throw new Error("この端末では WebGL2 を使えません");
  const buildings = link(gl, BUILDING_VERTEX, BUILDING_FRAGMENT);
  const ground = link(gl, GROUND_VERTEX, GROUND_FRAGMENT);
  const plain = link(gl, PLAIN_VERTEX, PLAIN_FRAGMENT);

  const upload = (data: ArrayBufferView, kind: number = gl.ARRAY_BUFFER) => {
    const buffer = gl.createBuffer();
    gl.bindBuffer(kind, buffer);
    gl.bufferData(kind, data, gl.STATIC_DRAW);
    return buffer;
  };
  type Block = { places: WebGLBuffer; grounds: WebGLBuffer; count: number };
  const toBlock = (data: Uint8Array): Block => ({
    places: upload(data),
    grounds: upload(groundsOf(city.ground, data)),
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

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, photo);
  gl.generateMipmap(gl.TEXTURE_2D);
  const set = (name: number, value: number) =>
    gl.texParameteri(gl.TEXTURE_2D, name, value);
  set(gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  set(gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  set(gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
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
  const forget = (shown: ReadonlySet<string>) => {
    for (const [key, block] of small) {
      if (small.size <= KEEP_TILES) return;
      if (!block || shown.has(key)) continue;
      gl.deleteBuffer(block.places);
      gl.deleteBuffer(block.grounds);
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
    /** 描いて、市の中の位置を画面の位置（左上からの割合）にする関数を返す */
    draw(view: CityView) {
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
        gl.useProgram(program);
        // 前の描き方の「1 棟ごとに進む」が残らないように
        for (let i = 0; i < 5; i++) {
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
      const onGround = start(ground, "ground");
      const { x, y, columns, rows } = city.ground;
      // 写真は市の範囲ちょうど（地面の升目は、それより少し広い）
      gl.uniform4f(onGround("photoArea"), x, 15812, 23625, 31066);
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

      const onBuilding = start(buildings, "around");
      gl.uniform2f(onBuilding("origin"), x, y);
      gl.uniform3fv(onBuilding("markColor"), color("place"));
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
          } else if (!small.has(tile.key)) {
            load(tile.key);
          }
        }
        forget(new Set(shown.map((t) => t.key)));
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
    },
  };
}

export type CityRenderer = ReturnType<typeof createCityRenderer>;
