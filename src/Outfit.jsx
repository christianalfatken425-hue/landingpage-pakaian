import { useRef, useState } from 'react'
import Button from './Button'
import Hanger from './Hanger'
import { bundlePrice, dollars, finalPrice, hoodies, pants, shoes } from './products'
import useReveal from './useReveal'

// folder = folder gambar di public/; slide = lama meluncur di gantungan (detik); crop = bagian foto yang mengisi bulatan pilihan (posisi / ukuran)
const RACK = [
  { folder: 'hoodie', kind: 'Hoodie', items: hoodies, view: 'depan', slide: .6, crop: '50% 58% / 330%' },
  { folder: 'celana', kind: 'Kargo', items: pants, view: 'depan', slide: .9, crop: '33.5% 72% / 560%' },
  { folder: 'sepatu', kind: 'Sepatu', items: shoes, view: 'lepas', crop: '50% 70% / 84% no-repeat' },
]
const START = [4, 1, 0] // marun, krem, putih

/** Nomor acak selain yang sedang dipakai. */
const another = (now, length) => (now + 1 + Math.floor(Math.random() * (length - 1))) % length

export default function Outfit() {
  const section = useRef(null)
  const [picks, setPicks] = useState(START)
  const outfit = RACK.map(({ items }, row) => items[picks[row]])
  const { total, before } = bundlePrice(outfit)
  useReveal(section)

  return (
    <section ref={section} id="padu-padan" aria-labelledby="judul-padu-padan" className="flex min-h-svh items-center overflow-x-clip px-5 py-[5svh] sm:px-[3vw]">
      <div className="grid w-full items-center gap-x-[4vw] gap-y-8 landscape:grid-cols-[1.5fr_1fr]">
        <div className="reveal">
          <div className="wardrobe" role="img" aria-label={RACK.map(({ kind }, row) => `${kind} ${outfit[row].name}`).join(', ')}>
            {RACK.slice(0, 2).map(({ folder, items, slide }, row) => <Hanger key={folder} folder={folder} items={items} at={picks[row]} slide={slide} />)}
            <div className="reel reel-sepatu" style={{ '--at': picks[2] }}>
              <div className="reel-strip">
                {shoes.map(({ id }) => <img key={id} src={`/sepatu/${id}-lepas.webp`} width="640" height="480" loading="lazy" alt="" />)}
              </div>
            </div>
          </div>
        </div>

        <div className="reveal min-w-0 [--d:150ms]">
          <h2 id="judul-padu-padan" className="font-display text-[clamp(2.75rem,min(5vw,11svh),5.5rem)] leading-none text-balance uppercase">Bingung mau pakai apa?</h2>
          <div className="mt-6 grid gap-5">
            {RACK.map(({ folder, kind, items, view, crop }, row) => {
              const { name, price, discount, sizeStep } = outfit[row]
              return (
                <fieldset key={folder} className="min-w-0">
                  <legend className="mb-2.5 flex w-full items-baseline justify-between gap-4 font-semibold">
                    <span>{kind} {name.toLowerCase()}</span>
                    <span>{discount && <s className="mr-2 font-normal">{dollars(price)}</s>}{sizeStep && 'mulai '}{dollars(finalPrice(outfit[row]))}</span>
                  </legend>
                  <div className="flex flex-wrap gap-1.5 sm:gap-2.5">
                    {items.map((item, i) => (
                      <label key={item.id} className="swatch" title={item.name} style={{ '--photo': `url(/${folder}/${item.id}-${view}.webp)`, '--crop': crop }}>
                        <input type="radio" name={`padu-${folder}`} aria-label={`${kind} ${item.name}`} checked={i === picks[row]} onChange={() => setPicks(picks.with(row, i))} className="sr-only" />
                      </label>
                    ))}
                  </div>
                </fieldset>
              )
            })}
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-ink/20 pt-5">
            <p role="status" className="font-semibold">
              Total mulai <span className="ml-1 font-display text-4xl leading-none font-normal">{dollars(total)}</span>
              {total < before && <s className="ml-2 font-normal"><span className="sr-only">Harga awal </span>{dollars(before)}</s>}
            </p>
            <Button className="btn btn-primary btn-cta" onClick={() => setPicks((now) => now.map((pick, row) => another(pick, RACK[row].items.length)))}>
              <span>Acak buatku</span>
              <span className="cta-icon">
                <svg className="ic-arrowRight" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M3 7h4l10 10h4M18 14l3 3-3 3M3 17h4l3-3M14 10l3-3h4M18 4l3 3-3 3" />
                </svg>
              </span>
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}
