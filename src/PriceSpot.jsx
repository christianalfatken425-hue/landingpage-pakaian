import { dollars, finalPrice } from './products'

/** Kertas label gantung. */
export function PaperTag({ className, children }) {
  return (
    <span aria-hidden="true" className={`price-tag pointer-events-none absolute z-10 ${className}`}>
      <span className="price-tag-paper">{children}</span>
    </span>
  )
}

/** Label harga gantung; kalau ada diskon, harga lama dicoret. */
export function PriceTag({ product, className }) {
  const { name, price, discount } = product
  return (
    <PaperTag className={className}>
      <span className="text-[13px] leading-none font-semibold">{name}</span>
      {discount && <span className="text-[13px] leading-none"><s>{dollars(price)}</s> <b>−{discount}%</b></span>}
      <span className="font-display text-[32px] leading-none">{dollars(finalPrice(product))}</span>
    </PaperTag>
  )
}

/** Area produk: label harga muncul saat kursor di atasnya, saat disentuh di HP, atau saat difokus lewat keyboard. */
export default function PriceSpot({ product, className, tagClassName }) {
  return (
    <button type="button" aria-label={`${product.name}, ${dollars(finalPrice(product))}`} className={`price-spot absolute cursor-default ${className}`}>
      <PriceTag product={product} className={tagClassName} />
    </button>
  )
}
