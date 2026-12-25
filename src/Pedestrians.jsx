import { useEffect, useRef } from 'react'
import { createShader } from './shader'

const WALK_SPEED = 2.5 // 1 = kecepatan asli video
const SHUTTER = .26 // detik; makin besar makin panjang jejak bayangannya
const FPS = 10 // gambar per detik yang ditampilkan; rendah = gerak patah-patah ala film
const TRAIL = .65 // kepekatan jejak, 0-1; orangnya sendiri selalu utuh

// Separuh atas video = warna, separuh bawah = alpha. Dipakai karena Safari tidak mendukung WebM transparan.
const FRAGMENT = `#version 300 es
precision mediump float; in vec2 uv; out vec4 result; uniform sampler2D video;
void main() {
  vec3 color = texture(video, vec2(uv.x, .5 + uv.y * .5)).rgb;
  float alpha = texture(video, vec2(uv.x, uv.y * .5)).r;
  color = mix(color, vec3(dot(color, vec3(.299, .587, .114))), .45); // diredam agar model tetap paling menonjol
  result = vec4(min(color, alpha), alpha);
}`

/** Slow shutter: jejak frame lama memudar perlahan, dan orangnya digambar utuh di atasnya. */
function createPainter(canvas, video) {
  const shader = createShader(canvas, FRAGMENT)
  if (!shader) return
  const { gl, draw } = shader
  const { width, height } = canvas
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
  // Presisi 16-bit supaya jejak benar-benar hilang, tidak menyisakan noda.
  const format = gl.getExtension('EXT_color_buffer_float') ? gl.RGBA16F : gl.RGBA8
  const trail = gl.createFramebuffer()
  const buffer = gl.createRenderbuffer()
  gl.bindRenderbuffer(gl.RENDERBUFFER, buffer)
  gl.renderbufferStorage(gl.RENDERBUFFER, format, width, height)
  gl.bindFramebuffer(gl.FRAMEBUFFER, trail)
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, buffer)
  gl.enable(gl.BLEND)
  const fade = (amount) => {
    gl.blendColor(0, 0, 0, amount)
    gl.blendFunc(gl.ZERO, gl.CONSTANT_ALPHA)
    draw()
  }
  const stack = () => {
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    draw()
  }

  let last
  let next = 0
  return (now) => {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video)
    gl.bindFramebuffer(gl.FRAMEBUFFER, trail)
    fade(last ? Math.exp(-Math.min(now - last, 100) / 1000 / SHUTTER) : 0)
    stack()
    last = now
    if (now < next) return // jejak tetap terkumpul, tampilannya ditahan
    next = Math.max(next + 1000 / FPS, now)

    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null)
    gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.COLOR_BUFFER_BIT, gl.NEAREST)
    fade(TRAIL)
    stack()
  }
}

/** onBlocked dipanggil saat browser menolak putar otomatis (mis. mode hemat daya); ketukan di latar lalu memutarnya. */
export default function Pedestrians({ playing, onBlocked, className }) {
  const canvasRef = useRef(null)
  const videoRef = useRef(null)

  useEffect(() => {
    const video = videoRef.current
    video.defaultPlaybackRate = video.playbackRate = WALK_SPEED
    const paint = createPainter(canvasRef.current, video)
    if (!paint || !video.requestVideoFrameCallback) return // foto cadangannya tetap tampil
    let handle
    const onFrame = (now) => {
      paint(now)
      canvasRef.current.style.background = 'none'
      handle = video.requestVideoFrameCallback(onFrame)
    }
    handle = video.requestVideoFrameCallback(onFrame)
    return () => video.cancelVideoFrameCallback(handle)
  }, [])

  useEffect(() => {
    const video = videoRef.current
    // Berhenti juga saat hero di luar layar, supaya hemat baterai.
    const observer = new IntersectionObserver(([{ isIntersecting }]) => {
      if (playing && isIntersecting) video.play().catch((error) => error.name === 'NotAllowedError' && onBlocked())
      else video.pause()
    })
    observer.observe(canvasRef.current)
    return () => observer.disconnect()
  }, [playing])

  return (
    <div className={className} aria-hidden="true">
      <canvas ref={canvasRef} width="1824" height="640" className="size-full object-cover" />
      {/* Harus di tengah: di layar tegak ujung kirinya di luar layar, dan browser HP tidak memutar video yang tidak terlihat */}
      <video ref={videoRef} src="/pejalan.mp4" autoPlay={playing} muted loop playsInline preload="auto"
        className="pointer-events-none absolute bottom-0 left-1/2 size-px object-cover opacity-0" />
    </div>
  )
}
