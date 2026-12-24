import { LETTERS, VIEW_BOX } from './letters'
import { createShader } from './shader'

const TEXTURE = { width: 2048, height: 1024, pad: 64 }

const COMMON = `#version 300 es
precision highp float;
uniform sampler2D letters;
uniform vec2 size;   // ukuran kanvas (px)
uniform vec4 box;    // posisi tulisan di kanvas: kiri, atas, lebar, tinggi (px)
uniform vec2 pad;    // tepi kosong tekstur (0-1)
uniform float time;
out vec4 color;

float coverage(vec2 p, float lod) { return textureLod(letters, pad + p * (1. - 2. * pad), lod).a; }`

/** Meleleh jadi genangan di lantai (halaman awal). */
export const PUDDLE = `${COMMON}

const float FLOOR = .7; // mulai meleleh, dihitung dari tinggi huruf

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y) * 2. - 1.;
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  vec2 p = (px - box.xy) / box.zw;
  float end = (size.y - box.y) / box.w;
  float melt = clamp((p.y - FLOOR) / (end - FLOOR), 0., 1.);

  // Huruf ditarik ke bawah, melebar di lantai, dan meliuk mengikuti arus.
  vec2 q = p;
  if (melt > 0.) {
    float pull = 1. - (1. - melt) * (1. - melt);
    q.y = FLOOR + (.975 - FLOOR) * pull;
    q.x = .5 + (p.x - .5) / (1. + .34 * melt * melt);
    float sway = noise(vec2(p.x * 3.2, p.y * 5. - time * .32)) + .5 * noise(vec2(p.x * 8., p.y * 11. - time * .55) + 7.);
    q.x += sway * .05 * smoothstep(0., .8, melt);
    q.y += noise(vec2(p.x * 6. + 3., time * .25)) * .03 * smoothstep(0., .4, melt);
  }

  // Makin jauh dari huruf makin kabur; pita warna di bawah ikut melebar karenanya.
  float lod = max(6.4 * smoothstep(0., .85, melt), log2(2048. * (1. - 2. * pad.x) / box.z));
  float v = 0.;
  if (melt > 0.) {
    float spread = exp2(lod) * .75;
    for (int i = 0; i < 12; i++) {
      float r = sqrt((float(i) + .5) / 12.), a = float(i) * 2.39996;
      v += coverage(q + r * spread * vec2(cos(a), sin(a)) / vec2(2048., 1024.), lod);
    }
    v /= 12.;
  } else v = coverage(q, lod);

  vec3 ink = vec3(.424);
  vec3 core = mix(ink, vec3(.70, .74, .76), smoothstep(.15, .9, melt));
  vec3 halo = vec3(.80, .93, .95);
  halo = mix(halo, vec3(1., .47, .30), smoothstep(.16, .30, v));
  halo = mix(halo, vec3(.13, .27, .86), smoothstep(.32, .46, v));
  halo = mix(halo, core, smoothstep(.50, .72, v));
  halo = mix(halo, mix(vec3(.80, .92, .94), core, v), smoothstep(.5, .78, melt)); // memudar pucat supaya teks di atasnya terbaca
  float liquid = smoothstep(.02, .30, melt);
  float alpha = mix(v, smoothstep(.02, .34, v), liquid) * mix(1., .62, smoothstep(.55, 1., melt));
  color = vec4(mix(ink, halo, liquid) * alpha, alpha);
}`

/** Tetesan pendek berujung bulat di bawah tiap kaki huruf (poster). Warnanya dari uniform ink. */
export const DRIPS = `${COMMON}
uniform vec3 ink;

// Tengah dan setengah lebar tiap kaki huruf, dalam satuan VIEW_BOX
const vec2 FEET[12] = vec2[](
  vec2(81, 27), vec2(154, 18), vec2(213, 18), vec2(260, 19), vec2(318, 19), vec2(362, 18),
  vec2(422, 18), vec2(494, 27), vec2(595, 16), vec2(650, 17), vec2(721, 18), vec2(779, 18));

void main() {
  vec2 px = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) - box.xy;
  vec2 p = px / box.zw;
  float zoom = box.z / 764., start = box.w * .985, room = size.y - box.y - start;
  p.x += sin(p.y * 7. - time * .9) * .006 * smoothstep(.55, 1., p.y); // kaki huruf ikut meliuk pelan
  float alpha = p.y < 1.02 ? coverage(p, max(log2(1920. / box.z), 0.)) : 0.;

  float y = px.y - start;
  for (int i = 0; i < 12 && y > -2.; i++) {
    float n = float(i), reach = room * (.62 + .3 * sin(n * 2.4 + time * .55));
    float along = clamp(y / reach, 0., 1.);
    float radius = FEET[i].y * zoom * mix(1., .6, smoothstep(0., .8, along)); // leher menyempit
    float x = p.x * box.z - (FEET[i].x - 34.) * zoom;
    float tip = FEET[i].y * zoom * .66, below = max(y - (reach - tip), 0.); // ujungnya bulat dan sedikit lebih gemuk
    float edge = min(abs(x) - radius + below * 2., length(vec2(x, y - reach + tip)) - tip);
    alpha = max(alpha, smoothstep(1., -1., edge));
  }
  color = vec4(ink * alpha, alpha);
}`

function createTexture(gl) {
  const { width, height, pad } = TEXTURE
  const [x, y, w, h] = VIEW_BOX
  const image = Object.assign(document.createElement('canvas'), { width, height })
  const context = image.getContext('2d')
  context.translate(pad, pad)
  context.scale((width - 2 * pad) / w, (height - 2 * pad) / h)
  context.translate(-x, -y)
  context.fill(new Path2D(LETTERS), 'evenodd')

  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
}

/** Pelukis UNKNOWN cair (PUDDLE atau DRIPS) di satu kanvas, atau null tanpa WebGL2. Semua ukuran dalam piksel kanvas. */
export function createLiquid(canvas, fragment) {
  const shader = createShader(canvas, fragment)
  if (!shader) return null
  const { gl, program, draw } = shader
  createTexture(gl)
  const at = Object.fromEntries(['size', 'box', 'pad', 'time', 'ink'].map((name) => [name, gl.getUniformLocation(program, name)]))
  gl.uniform2f(at.pad, TEXTURE.pad / TEXTURE.width, TEXTURE.pad / TEXTURE.height)

  return {
    resize(width, height, box) {
      Object.assign(canvas, { width, height })
      gl.viewport(0, 0, width, height)
      gl.uniform2f(at.size, width, height)
      gl.uniform4f(at.box, ...box)
    },
    setInk: (ink) => gl.uniform3f(at.ink, ...ink),
    draw(time) {
      gl.uniform1f(at.time, time)
      draw()
    },
    dispose: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  }
}
