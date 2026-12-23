import { dollars, finalPrice } from './products'

/** Label harga gantung; kalau ada diskon, harga lama dicoret. */
export function PriceTag({ product, className }) {
  const { name, price, discount } = product
  return (
    <span aria-hidden="true" className={`price-tag pointer-events-none absolute z-10 ${className}`}>
      <span className="price-tag-paper">
        <span className="text-[13px] leading-none font-semibold">{name}</span>
        {discount && <span className="text-[13px] leading-none"><s>{dollars(price)}</s> <b>−{discount}%</b></span>}
        <span className="font-display text-[32px] leading-none">{dollars(finalPrice(product))}</span>
      </span>
    </span>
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
