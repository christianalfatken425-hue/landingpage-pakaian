import { useRef } from 'react'
import PriceSpot from './PriceSpot'
import { hoodie, kargo, sepatu } from './products'
import useReveal from './useReveal'

const ITEMS = [
  { product: hoodie, image: '/hoodie.webp', alt: 'Hoodie abu-abu tua dengan kantong depan, dilihat dari dekat' },
  { product: kargo, image: '/kargo.webp', alt: 'Jeans kargo biru tua dengan kantong samping, dilihat dari dekat' },
  { product: sepatu, image: '/sepatu.webp', alt: 'Sepasang sneaker putih dan abu-abu muda di bawah ujung jeans' },
]

/** Huruf condensed yang selalu ditarik selebar kolom, serupa tulisan UNKNOWN di hero. */
function WideLabel({ children }) {
  return (
    <svg viewBox="0 0 260 89" role="img" aria-label={children} className="block w-full">
      <text x="-2" y="87.5" textLength="263" lengthAdjust="spacingAndGlyphs" fontSize="100" fill="currentColor" className="font-display uppercase">
        {children}
      </text>
    </svg>
  )
}

export default function Collection() {
  const section = useRef(null)
  useReveal(section)

  return (
    <section ref={section} id="koleksi" aria-labelledby="judul-koleksi" className="flex flex-col justify-center gap-8 sm:gap-[3svh] landscape:min-h-svh bg-night px-5 py-16 text-page sm:px-[3vw] sm:py-[5svh]">
      <h2 id="judul-koleksi" className="sr-only">Koleksi</h2>
      <p className="reveal text-center text-lg leading-snug font-medium text-balance sm:text-xl">Tiga barang. Satu look yang jadi.</p>
      <ul className="grid w-full gap-x-[1.5vw] gap-y-16 sm:grid-cols-3">
        {ITEMS.map(({ product, image, alt }, i) => (
          <li key={product.name} className="reveal" style={{ '--d': `${i * 120}ms` }}>
            <div className="card-hover relative">
              <img src={image} alt={alt} width="864" height="1152" loading="lazy" className="aspect-3/4 w-full object-cover sm:max-h-[58svh]" />
              <PriceSpot product={product} className="inset-0" tagClassName="right-4 bottom-4" />
            </div>
            <h3 className="mt-5"><WideLabel>{product.name}</WideLabel></h3>
          </li>
        ))}
      </ul>
    </section>
  )
}
