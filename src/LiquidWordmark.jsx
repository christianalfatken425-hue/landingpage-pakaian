import { useEffect, useRef } from 'react'
import { createLiquid, PUDDLE } from './liquid'

/**
 * Tulisan UNKNOWN yang meleleh di lantai. Posisinya mengikuti <Wordmark> tepat sebelum kanvas ini;
 * tanpa WebGL2, <Wordmark> biasa yang tetap tampil.
 */
export default function LiquidWordmark({ playing, className }) {
  const canvasRef = useRef(null)
  const drawRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const liquid = createLiquid(canvas, PUDDLE)
    if (!liquid) return

    let elapsed = 0
    drawRef.current = (delta = 0) => {
      elapsed += delta
      liquid.draw(elapsed)
    }
    const observer = new ResizeObserver(() => {
      const frame = canvas.getBoundingClientRect()
      if (!frame.width) return // disembunyikan di layar tegak
      const scale = Math.min(devicePixelRatio, 1.5)
      const word = canvas.previousElementSibling.getBoundingClientRect()
      liquid.resize(frame.width * scale, frame.height * scale,
        [word.left - frame.left, word.top - frame.top, word.width, word.height].map((n) => n * scale))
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
