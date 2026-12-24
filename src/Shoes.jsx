import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import Button from './Button'
import Details from './Details'
import { MenuIcon } from './Sidebar'
import { PaperTag } from './PriceSpot'
import { atSize, dollars, finalPrice, shoes, shoeSizes } from './products'
import { reducedMotion } from './scroll'
import useReveal from './useReveal'

// Sama dengan tools/render-sepatu.py: bingkai tiap seperempat putaran, disusun 4 kolom
const FRAMES = 24
const COLUMNS = 4

// Daerah kursor tiap sepatu (persen dari gambar, ujung sepatu depan di kiri). Yang depan ditulis terakhir supaya menang di bagian yang bertumpuk
const BACK_SHOE = [[31, 42], [32, 26], [35, 8], [42, 6], [50, 3], [58, 5], [70, 20], [84, 31], [87, 38], [86, 47], [70, 51], [45, 49]]
const FRONT_SHOE = [[11, 84], [13, 77], [24, 66], [38, 46], [45, 40], [52, 42], [59, 39], [65, 42], [67, 60], [66, 78], [55, 84], [30, 95], [16, 95]]

/** Satu sepatu per halaman. Tombol kiri/kanan memutar seluruh ruangan sampai panggung sepatu berikutnya ada di depan. */
export default function Shoes() {
  const section = useRef(null)
  const panel = useRef(null)
  const spin = useRef(null)
  const sheets = useRef([])
  const busy = useRef(false)
  const wasOpen = useRef(false)
  const [view, setView] = useState({ index: 0 }) // sweep dan frame hanya ada selama ruangan berputar
  const [open, setOpen] = useState(false)
  const shoe = shoes[view.index]
  // Tiap sepatu punya satu label di tumitnya: harga di sepatu atas, ukuran di sepatu depan
  const side = (x) => `${shoe.mirrored ? 100 - x : x}%`
  const last = shoeSizes.length - 1
  const tags = [
    { label: 'Price', range: [0, last].map((n) => dollars(finalPrice(atSize(shoe, n)))).join(' – '), left: 24, top: 9, area: BACK_SHOE },
    { label: 'US men’s size', range: `${shoeSizes[0]} – ${shoeSizes[last]}`, left: 74, top: 70, area: FRONT_SHOE },
  ]
  useReveal(section)

  useEffect(() => () => spin.current?.kill(), [])
  // Tombol yang diklik hilang saat isinya berganti, jadi fokus keyboard dipindahkan ke isi yang baru
  useEffect(() => {
    if (open !== wasOpen.current) panel.current.focus({ preventScroll: true })
    wasOpen.current = open
  }, [open])

  const slide = async (direction) => {
    if (busy.current) return
    const from = view.index
    const to = (from + direction + shoes.length) % shoes.length
    setOpen(false)
    if (reducedMotion) return setView({ index: to })
    busy.current = true
    const sweep = direction > 0 ? from : to // lembar ke-n berisi putaran dari sepatu n ke n + 1; mundur = dibalik
    await sheets.current[sweep].decode().catch(() => {}) // tunggu lembarnya siap supaya bingkai pertama tidak kosong
    const turn = { at: 0 }
    spin.current = gsap.to(turn, {
      at: FRAMES, duration: 1.3, ease: 'none', // laju pelan-cepat-pelan sudah ada di bingkainya
      onUpdate: () => {
        const step = Math.min(Math.floor(turn.at), FRAMES - 1)
        setView({ index: turn.at < FRAMES / 2 ? from : to, sweep, frame: direction > 0 ? step : FRAMES - 1 - step })
      },
      onComplete: () => {
        busy.current = false
        setView({ index: to })
      },
    })
  }

  return (
    <section ref={section} id="sepatu" aria-label="Shoes" className="flex min-h-svh items-center overflow-x-clip bg-white px-5 py-[5svh] sm:px-[3vw]">
      <div className="grid w-full items-center gap-x-[4vw] gap-y-6 landscape:grid-cols-[1.25fr_1fr]">
        <div className="reveal">
          <button type="button" className="shoe" aria-expanded={open} aria-controls="isi-sepatu" aria-label={`${shoe.name} Shoes, ${tags.map(({ label, range }) => `${label} ${range}`).join(', ')}. ${open ? 'Close' : 'Open'} cart`}
            onClick={() => busy.current || setOpen(!open)}>
            {shoes.map(({ id }, i) => [
              <img key={id} src={`/sepatu/${id}.webp`} width="1400" height="1050" loading="lazy" alt="" className={view.sweep === undefined && i === view.index ? 'is-shown' : ''} />,
              <span key={`${id}-putar`} className={`strip ${i === view.sweep ? 'is-shown' : ''}`}>
                <img ref={(img) => { sheets.current[i] = img }} src={`/sepatu/${id}-putar.webp`} width="3200" height="3600" loading="lazy" alt=""
                  style={i === view.sweep ? { transform: `translate(${-100 * (view.frame % COLUMNS) / COLUMNS}%, ${-100 * Math.floor(view.frame / COLUMNS) * COLUMNS / FRAMES}%)` } : undefined} />
              </span>,
            ])}
            {tags.map(({ label, area }) => <span key={label} className="shoe-area absolute inset-0" style={{ clipPath: `polygon(${area.map(([x, y]) => `${side(x)} ${y}%`)})` }} />)}
            {tags.map(({ label, range, left, top }) => (
              <span key={label} className="pointer-events-none absolute" style={{ left: side(left), top: `${top}%` }}>
                <PaperTag className="-translate-x-1/2">
                  <span className="text-[13px] leading-none font-semibold whitespace-nowrap">{label}</span>
                  <span className="font-display text-[24px] leading-none whitespace-nowrap">{range}</span>
                </PaperTag>
              </span>
            ))}
          </button>
          <div className="mt-4 flex items-center justify-center gap-5">
            <Button className="icon-btn" aria-label="Previous shoes" onClick={() => slide(-1)}><MenuIcon d="M15 5l-7 7 7 7" /></Button>
            <span role="status" className="min-w-12 text-center font-semibold tabular-nums"><span className="sr-only">Shoes </span>{view.index + 1} / {shoes.length}</span>
            <Button className="icon-btn" aria-label="Next shoes" onClick={() => slide(1)}><MenuIcon d="M9 5l7 7-7 7" /></Button>
          </div>
        </div>

        <div ref={panel} id="isi-sepatu" tabIndex={-1} className="reveal min-w-0 outline-none">
          {open ? (
            <div key={`${shoe.id}-keranjang`} className="swap-in relative max-w-sm">
              <Details item={shoe} kind="Shoes" titleId="judul-sepatu" sizes={shoeSizes} sizeLabel="US men’s size" cart />
              <Button className="icon-btn absolute! top-0 right-0 min-[1180px]:right-auto min-[1180px]:left-full min-[1180px]:ml-4" aria-label="Close cart" onClick={() => setOpen(false)}><MenuIcon d="M6 6l12 12M18 6L6 18" /></Button>
            </div>
          ) : (
            <div key={shoe.id} className="swap-in">
              <h2 className="font-display text-[clamp(2.75rem,6vw,6rem)] leading-none text-balance uppercase">{shoe.title}</h2>
              <p className="mt-4 max-w-[36ch] text-base leading-snug font-medium text-pretty sm:text-lg">{shoe.text}</p>
              <Button className="btn btn-primary btn-cta mt-6" onClick={() => setOpen(true)}>
                <span>See the price</span>
                <span className="cta-icon">
                  <svg className="ic-arrowRight" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </span>
              </Button>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
