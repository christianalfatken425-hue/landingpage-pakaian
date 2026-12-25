import { useEffect, useRef, useState } from 'react'
import Closeup from './Closeup'
import { PriceTag } from './PriceSpot'
import { dollars, finalPrice } from './products'
import { initRail } from './rail'
import useReveal from './useReveal'

/** Satu halaman rel. `id` = id halaman sekaligus folder gambarnya di public/; `kind` = jenis barang di belakang nama warnanya. */
export default function ClothesRail({ id, kind, title, items, className = '' }) {
  const section = useRef(null)
  const rail = useRef(null)
  const [picked, setPicked] = useState(null)
  useReveal(section)
  useEffect(() => initRail(rail.current), [])

  return (
    <section ref={section} id={id} aria-labelledby={`judul-${id}`} className={`flex min-h-svh flex-col justify-center gap-[5svh] overflow-x-clip px-5 py-[5svh] sm:px-[3vw] ${className}`}>
      <h2 id={`judul-${id}`} className="reveal text-center font-display text-[clamp(2.75rem,7vw,6.5rem)] leading-none text-balance uppercase">{title}</h2>
      <ul ref={rail} className="rail reveal">
        {items.map((item, i) => (
          <li key={item.id} style={{ '--d': `${i * 100}ms` }}>
            <button type="button" aria-haspopup="dialog" aria-label={`${item.name} ${kind}, ${dollars(finalPrice(item))}`}
              onClick={(e) => setPicked({ item, at: e.timeStamp, from: e.currentTarget.querySelector('.front').getBoundingClientRect() })}>
              <span className="side"><img src={`/${id}/${item.id}-putar.webp`} width="5760" height="680" loading="lazy" alt="" /></span>
              <img className="front" src={`/${id}/${item.id}-depan.webp`} width="740" height="1000" alt="" />
              <PriceTag product={item} className="top-[24%] left-[58%]" />
            </button>
          </li>
        ))}
      </ul>
      <Closeup picked={picked} kind={kind} folder={id} />
    </section>
  )
}
