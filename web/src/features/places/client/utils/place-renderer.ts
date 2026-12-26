import {
  buildMesh,
  GROUND_REACH,
  type PlaceModel,
  type PlaceView,
  topOf,
  toRgb,
  toScreen,
  viewMatrix,
} from "../../shared/utils/place-scene";

/** 端は空の色に溶かす（切り出した所の切れ目を見せない） */
const FADE = `precision mediump float;
uniform vec3 sky;
float away(vec2 p) { return smoothstep(200.0, 258.0, length(p)); }`;

const WALL_VERTEX = `attribute vec3 point, normal;
uniform mat4 matrix;
varying vec3 at, facing;
void main() { at = point; facing = normal; gl_Position = matrix * vec4(point, 1.0); }`;
const WALL_FRAGMENT = `${FADE}
uniform vec3 color;
varying vec3 at, facing;
void main() {
  vec3 n = normalize(facing);
  float light = 0.60 + 0.30 * max(dot(n, normalize(vec3(-0.45, -0.6, 0.75))), 0.0) + 0.14 * max(n.z, 0.0);
  light *= mix(0.82, 1.0, smoothstep(0.0, 14.0, at.z));
  gl_FragColor = vec4(mix(color * light, sky, away(at.xy)), 1.0);
}`;
const FLAT_VERTEX = `attribute vec3 point;
uniform mat4 matrix;
uniform float lift;
varying vec2 at;
void main() { at = point.xy; gl_Position = matrix * vec4(point, 1.0); gl_Position.z -= lift * gl_Position.w; }`;
const GROUND_FRAGMENT = `${FADE}
uniform sampler2D photo;
uniform vec3 color;
varying vec2 at;
void main() {
  vec3 ground = texture2D(photo, vec2(at.x, -at.y) / ${(GROUND_REACH * 2).toFixed(1)} + 0.5).rgb;
  gl_FragColor = vec4(mix(mix(ground, color, 0.28), sky, away(at)), 1.0);
}`;
const LINE_FRAGMENT = `${FADE}
uniform vec3 color;
varying vec2 at;
void main() { gl_FragColor = vec4(color, 0.42 * (1.0 - away(at))); }`;

const COLORS = {
  sky: "--mirai-place-sky",
  ground: "--mirai-place-ground",
  around: "--mirai-place-around",
  place: "--mirai-place-building",
  line: "--mirai-place-line",
} as const;

function link(gl: WebGLRenderingContext, vertex: string, fragment: string) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error("立体の準備ができませんでした");
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) ?? "立体を描けません");
  }
  return program;
}

/** canvas に、議案の場所とまわりの建物を描く。使えない端末では Error を投げる */
export function createPlaceRenderer(
  canvas: HTMLCanvasElement,
  model: PlaceModel,
  photo: TexImageSource
) {
  const gl = canvas.getContext("webgl", { antialias: true });
  if (!gl) throw new Error("この端末では WebGL を使えません");

  const walls = link(gl, WALL_VERTEX, WALL_FRAGMENT);
  const ground = link(gl, FLAT_VERTEX, GROUND_FRAGMENT);
  const lines = link(gl, FLAT_VERTEX, LINE_FRAGMENT);

  const upload = (data: Float32Array) => {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return { buffer, count: data.length / 3 };
  };
  const toBuffers = (shape: PlaceModel["place"]) => {
    const mesh = buildMesh(shape);
    return {
      points: upload(mesh.points),
      normals: upload(mesh.normals),
      lines: upload(mesh.lines),
    };
  };
  const around = toBuffers(model.around);
  const place = toBuffers(model.place);
  const g = GROUND_REACH;
  const floor = upload(
    new Float32Array([
      ...[-g, -g, 0, g, -g, 0, g, g, 0],
      ...[-g, -g, 0, g, g, 0, -g, g, 0],
    ])
  );
  const top = topOf(model.place);

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, photo);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    gl.LINEAR_MIPMAP_LINEAR
  );
  const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
  if (sharp) {
    gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  }
  gl.enable(gl.DEPTH_TEST);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  const bind = (
    program: WebGLProgram,
    name: string,
    buffer: WebGLBuffer | null
  ) => {
    const spot = gl.getAttribLocation(program, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(spot);
    gl.vertexAttribPointer(spot, 3, gl.FLOAT, false, 0, 0);
  };

  return {
    /** 見る所のもとになる、いちばん高い所 */
    top,
    /** 描いて、札を立てる所（左上からの割合）を返す */
    draw(view: PlaceView) {
      const style = getComputedStyle(canvas);
      const color = (name: keyof typeof COLORS) =>
        toRgb(style.getPropertyValue(COLORS[name]));
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
      const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      gl.viewport(0, 0, width, height);

      const sky = color("sky");
      const matrix = viewMatrix(view, top, width / height);
      gl.clearColor(...sky, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const start = (program: WebGLProgram, name: keyof typeof COLORS) => {
        // biome-ignore lint/correctness/useHookAtTopLevel: WebGL の命令で、React の hook ではない
        gl.useProgram(program);
        const spot = (key: string) => gl.getUniformLocation(program, key);
        gl.uniformMatrix4fv(spot("matrix"), false, matrix);
        gl.uniform3fv(spot("sky"), sky);
        gl.uniform3fv(spot("color"), color(name));
        gl.uniform1f(spot("lift"), program === lines ? 0.0006 : 0);
      };

      gl.disable(gl.BLEND);
      start(ground, "ground");
      bind(ground, "point", floor.buffer);
      gl.drawArrays(gl.TRIANGLES, 0, floor.count);
      for (const [shape, name] of [
        [around, "around"],
        [place, "place"],
      ] as const) {
        start(walls, name);
        bind(walls, "point", shape.points.buffer);
        bind(walls, "normal", shape.normals.buffer);
        gl.drawArrays(gl.TRIANGLES, 0, shape.points.count);
      }
      gl.enable(gl.BLEND);
      start(lines, "line");
      for (const shape of [around, place]) {
        bind(lines, "point", shape.lines.buffer);
        gl.drawArrays(gl.LINES, 0, shape.lines.count);
      }
      return toScreen(matrix, top);
    },
  };
}

export type PlaceRenderer = ReturnType<typeof createPlaceRenderer>;
