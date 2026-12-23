import { useEffect, useRef } from 'react'
import { LETTERS, VIEW_BOX } from './letters'
import { createShader } from './shader'

const TEXTURE = { width: 2048, height: 1024, pad: 64 }

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D letters;
uniform vec2 size;   // ukuran kanvas (px)
uniform vec4 box;    // posisi tulisan di kanvas: kiri, atas, lebar, tinggi (px)
uniform vec2 pad;    // tepi kosong tekstur (0-1)
uniform float time;
out vec4 color;

const float FLOOR = .7; // mulai meleleh, dihitung dari tinggi huruf

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y) * 2. - 1.;
}

float coverage(vec2 p, float lod) { return textureLod(letters, pad + p * (1. - 2. * pad), lod).a; }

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

/**
 * Tulisan UNKNOWN yang meleleh di lantai. Posisinya mengikuti <Wordmark> tepat sebelum kanvas ini;
 * tanpa WebGL2, <Wordmark> biasa yang tetap tampil.
 */
export default function LiquidWordmark({ playing, className }) {
  const canvasRef = useRef(null)
  const drawRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const shader = createShader(canvas, FRAGMENT)
    if (!shader) return
    const { gl, program, draw } = shader
    createTexture(gl)
    const uniform = (name) => gl.getUniformLocation(program, name)
    const [size, box, pad, time] = ['size', 'box', 'pad', 'time'].map(uniform)
    gl.uniform2f(pad, TEXTURE.pad / TEXTURE.width, TEXTURE.pad / TEXTURE.height)

    let elapsed = 0
    drawRef.current = (delta = 0) => {
      elapsed += delta
      gl.uniform1f(time, elapsed)
      draw()
    }
    const observer = new ResizeObserver(() => {
      const frame = canvas.getBoundingClientRect()
      if (!frame.width) return // disembunyikan di layar tegak
      const scale = Math.min(devicePixelRatio, 1.5)
      const word = canvas.previousElementSibling.getBoundingClientRect()
      canvas.width = frame.width * scale
      canvas.height = frame.height * scale
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(size, canvas.width, canvas.height)
      gl.uniform4f(box, (word.left - frame.left) * scale, (word.top - frame.top) * scale, word.width * scale, word.height * scale)
      drawRef.current()
    })
    observer.observe(canvas)
    canvas.dataset.ready = ''
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!playing || !drawRef.current) return
    let frame
    let last
    const tick = (now) => {
      drawRef.current(last ? Math.min(now - last, 100) / 1000 : 0)
      last = now
      frame = requestAnimationFrame(tick)
    }
    // Hanya jalan saat terlihat: di luar layar atau di layar tegak kanvas ini diam.
    const observer = new IntersectionObserver(([{ isIntersecting }]) => {
      cancelAnimationFrame(frame)
      last = undefined
      if (isIntersecting) frame = requestAnimationFrame(tick)
    })
    observer.observe(canvasRef.current)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [playing])

  return <canvas ref={canvasRef} aria-hidden="true" className={className} />
}
