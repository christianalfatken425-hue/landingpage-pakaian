import { useRef, useState } from 'react'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import Button from './Button'
import LiquidWordmark from './LiquidWordmark'
import Pedestrians from './Pedestrians'
import PriceSpot from './PriceSpot'
import Wordmark from './Wordmark'
import { hoodie, kargo, sepatu } from './products'
import { reducedMotion, scrollToId } from './scroll'

gsap.registerPlugin(useGSAP)

export default function Hero() {
  const hero = useRef(null)
  const [playing, setPlaying] = useState(!reducedMotion)

  useGSAP(() => {
    if (reducedMotion) return
    // Angka terakhir = detik mulai. Yang bergerak adalah kamera (seluruh adegan); model sendiri tidak pernah dianimasikan.
    gsap.timeline({ defaults: { ease: 'power3.out' } })
      .from('.hero-scene', { opacity: 0, duration: .4, ease: 'none' }, 0)
      .from('.hero-scene', { yPercent: 100, duration: 1.3, ease: 'power3.inOut', clearProps: 'transform' }, .3)
      .fromTo('.hero-wordmark, .hero-liquid',
        { clipPath: 'inset(100% 0 0 0)', opacity: 0 },
        { clipPath: 'inset(0% 0 0 0)', opacity: 1, duration: .8, ease: 'power3.inOut' }, 1.4)
      .from('.hero-headline', { opacity: 0, y: 28, duration: .5 }, 2.1)
      .from('.hero-detail', { opacity: 0, y: 16, duration: .35, stagger: .15 }, 2.5)
  }, { scope: hero })

  return (
    <section ref={hero} className="hero relative isolate h-svh min-h-[540px] overflow-hidden landscape:min-h-[360px]">
      <div className="hero-scene absolute inset-0 -z-10 isolate">
        <div className="hero-ceiling absolute inset-x-0 bottom-[calc(100%-1px)] h-full" aria-hidden="true">
          <img src="/studio.webp" alt="" className="hero-studio absolute inset-x-0 bottom-0 w-full -scale-y-100 object-cover" />
        </div>
        <img src="/studio.webp" alt="" className="hero-studio absolute inset-x-0 top-0 -z-40 w-full object-cover" />
        <Wordmark className="hero-wordmark absolute -z-30 text-type" />
        <LiquidWordmark playing={playing} className="hero-liquid absolute inset-0 -z-30 size-full portrait:hidden" />
        <Pedestrians playing={playing} className="hero-crowd absolute left-1/2 -z-20 -translate-x-1/2" />
        {/* Seluruh latar adalah tombol jeda; model dan label harga ada di atasnya */}
        <button type="button" onClick={() => setPlaying(!playing)} aria-label={playing ? 'Pause background video' : 'Play background video'}
          className="absolute inset-0 -z-20 cursor-pointer -outline-offset-4 outline-ink focus-visible:outline-2" />
        <div className="hero-model absolute left-1/2 -z-10 aspect-[336/960] -translate-x-1/2">
          <img src="/model.webp" width="336" height="960" fetchPriority="high" className="size-full"
            alt="Model in a gray hoodie and blue cargo jeans, standing still and facing the camera" />
          <PriceSpot product={hoodie} className="inset-x-[3%] top-[12%] h-[39%]" tagClassName="top-[30%] left-full" />
          <PriceSpot product={kargo} className="inset-x-[20%] top-[51%] h-[35%]" tagClassName="top-[30%] right-full mr-2" />
          <PriceSpot product={sepatu} className="inset-x-[24%] top-[86%] h-[14%]" tagClassName="bottom-0 left-full ml-2 landscape:bottom-3/4 landscape:max-sm:bottom-[125%]" />
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-5 bottom-6 flex flex-col gap-4 landscape:inset-x-[3vw] landscape:bottom-[4svh] landscape:flex-row landscape:items-end landscape:justify-between">
        <div>
          <h1 className="hero-headline font-display text-[clamp(2.75rem,12vw,5rem)] leading-none uppercase landscape:text-[clamp(1.375rem,3.3vw,3rem)]">Plain. Looks expensive.</h1>
          <p className="hero-detail mt-2 text-base leading-snug font-medium text-balance landscape:max-w-[38vw] landscape:max-lg:text-[13px]">
            Everyone else is trying hard. You just showed up.
          </p>
        </div>
        <div className="hero-detail">
          <Button className="btn btn-primary btn-cta pointer-events-auto" onClick={() => scrollToId('koleksi')}>
            <span>See the look</span>
            <span className="cta-icon">
              <svg className="ic-arrowRight" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </span>
          </Button>
        </div>
      </div>
    </section>
  )
}
