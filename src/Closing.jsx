import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import Button from './Button'
import { dollars, finalPrice, hoodies, pants } from './products'
import { reducedMotion, scrollToId } from './scroll'
import useReveal from './useReveal'
import Wordmark from './Wordmark'

// at = titik di foto aslinya (persen dari kiri, dari atas) yang disorot kotak fokus
const SPOTS = [
  { photo: 'hoodie', at: [42, 9], text: 'Kerahnya longgar, nggak mencekik' },
  { photo: 'kargo', at: [72, 52], text: 'Kantong samping buat HP dan dompet' },
  { photo: 'hoodie', at: [70, 76], text: 'Saku depan buat tangan yang kedinginan' },
  { photo: 'kargo', at: [66, 18], text: 'Kakinya longgar, enak dibawa jalan' },
]
const STAY = 3.6 // detik di tiap titik

const cheapest = (items) => dollars(Math.min(...items.map((item) => finalPrice(item))))

/** Kedua foto di atas kertas; dipakai dua kali: buram berbintik di bawah, tajam di dalam kotak fokus. */
function Photos({ look, children }) {
  return ['kargo', 'hoodie'].map((name) => (
    <div key={name} className={`focus-photo focus-${name}`}>
      <img src={`/fokus/${name}-${look}.webp`} width="864" height="1152" loading="lazy" alt="" />
      {children?.(name)}
    </div>
  ))
}

export default function Closing() {
  const section = useRef(null)
  const [spot, setSpot] = useState(0)
  const [free, setFree] = useState(false) // kotak sedang mengikuti kursor
  useReveal(section)

  const focusOn = (x, y, duration) =>
    gsap.to(section.current, { '--x': `${x}px`, '--y': `${y}px`, duration: reducedMotion ? 0 : duration, ease: 'power3.out', overwrite: true })

  useEffect(() => {
    if (free) return
    const aim = (duration) => {
      const page = section.current.getBoundingClientRect()
      const mark = section.current.querySelector(`[data-spot="${spot}"]`).getBoundingClientRect()
      focusOn(mark.x - page.x, mark.y - page.y, duration)
    }
    aim(1.4)
    const resize = new ResizeObserver(() => aim(0))
    resize.observe(section.current)
    const next = reducedMotion ? null : gsap.delayedCall(STAY, () => setSpot((spot + 1) % SPOTS.length))
    return () => {
      resize.disconnect()
      next?.kill()
    }
  }, [spot, free])

  const follow = (e) => {
    if (e.pointerType !== 'mouse') return
    const page = section.current.getBoundingClientRect()
    setFree(true)
    focusOn(e.clientX - page.x, e.clientY - page.y, .6)
  }

  return (
    <section ref={section} id="penutup" aria-labelledby="judul-penutup" className="focus-page" onPointerMove={follow} onPointerLeave={() => setFree(false)}>
      <div className="focus-layer is-blurred" aria-hidden="true">
        <Photos look="buram">
          {(name) => SPOTS.map(({ photo, at }, i) => photo === name && <i key={i} data-spot={i} className="absolute" style={{ left: `${at[0]}%`, top: `${at[1]}%` }} />)}
        </Photos>
      </div>
      <div className="focus-layer is-sharp" aria-hidden="true"><Photos look="tajam" /></div>
      <div className="focus-lines" aria-hidden="true"><i /><i /><i /><i /></div>
      <p className={`focus-note ${free ? 'opacity-0' : ''}`} aria-hidden="true"><span key={spot} className="swap-in block"><span className="block">{SPOTS[spot].text}</span></span></p>

      <div className="focus-words">
        <div className="reveal"><Wordmark className="mx-auto h-[clamp(72px,13svh,120px)] w-[min(100%,300px)]" /></div>
        <h2 id="judul-penutup" className="reveal mt-5 font-display text-[clamp(2rem,3.1vw,3.25rem)] leading-[1.05] text-balance uppercase [--d:100ms]">Nyaman dulu, kerennya ikut</h2>
        <p className="reveal mt-4 text-base leading-snug font-medium text-pretty [--d:200ms]">Potongannya longgar, warnanya kalem. Dari kelas pagi sampai nongkrong malam, kamu nggak perlu pulang buat ganti baju.</p>
        <div className="reveal mt-6 flex flex-wrap justify-center gap-3 [--d:300ms]">
          <Button className="btn btn-primary btn-cta" onClick={() => scrollToId('padu-padan')}>
            <span>Rakit outfitku</span>
            <span className="cta-icon">
              <svg className="ic-arrowRight" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </span>
          </Button>
        </div>
        <p className="reveal mt-4 text-sm font-semibold [--d:400ms]">Hoodie mulai {cheapest(hoodies)}. Kargo mulai {cheapest(pants)}.</p>
      </div>
    </section>
  )
}
