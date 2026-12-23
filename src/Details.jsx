import { useId, useState } from 'react'
import Button from './Button'
import { MenuIcon } from './Sidebar'
import { atSize, dollars, finalPrice, findCoupon } from './products'

const MAX_QUANTITY = 9

function CouponForm({ coupon, onChange }) {
  const id = useId()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')

  const apply = () => {
    const found = findCoupon(code)
    onChange(found)
    setError(found ? '' : code.trim() ? 'Kode ini tidak cocok. Cek lagi ejaannya.' : 'Masukkan kodenya dulu.')
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); apply() }}>
      <label htmlFor={id} className="font-semibold">Punya kode kupon?</label>
      <div className="mt-2 flex gap-2">
        <input id={id} value={code} onChange={(e) => setCode(e.target.value)} placeholder="Masukkan kode" autoComplete="off" autoCapitalize="characters" spellCheck="false"
          aria-invalid={!!error} aria-describedby={`${id}-pesan`}
          className="h-[42px] min-w-0 flex-1 rounded-full border border-type bg-surface px-5 text-base uppercase outline-offset-3 outline-ink placeholder:text-type placeholder:normal-case focus-visible:outline-2" />
        <Button className="btn btn-primary" onClick={apply}>Pakai</Button>
      </div>
      <p id={`${id}-pesan`} role="status" className={`mt-2 min-h-5 text-sm ${error ? 'text-[#a3271b]' : ''}`}>
        {error || (coupon && `Kode ${coupon.code} masuk. Harganya turun ${coupon.percent}%.`)}
      </p>
    </form>
  )
}

/** Harga, ukuran, dan kupon satu barang. `cart` menambahkan jumlah dan total. */
export default function Details({ item, kind, titleId, sizes, cart }) {
  const sizeGroup = useId()
  const [coupon, setCoupon] = useState(null)
  const [quantity, setQuantity] = useState(1)
  const [size, setSize] = useState(1)
  const { price, discount } = atSize(item, size)
  const total = finalPrice({ price, discount }, coupon?.percent)

  return (
    <div className="closeup-details grid w-full grid-cols-[minmax(0,1fr)] max-w-sm gap-6">
      <div>
        <h2 id={titleId} className="font-display text-[clamp(2.5rem,5vw,4.5rem)] leading-none uppercase">{kind} <span className="whitespace-nowrap">{item.name}</span></h2>
        <p className="mt-4 flex flex-wrap items-baseline gap-x-3">
          <span className="font-display text-4xl leading-none">{dollars(total)}</span>
          {total < price && <s className="text-lg"><span className="sr-only">Harga awal </span>{dollars(price)}</s>}
          {discount && <b>Diskon {discount}%</b>}
        </p>
      </div>
      <fieldset>
        <legend className="mb-2 font-semibold">Pilih ukuranmu</legend>
        <div className="flex flex-wrap gap-2">
          {sizes.map((label, i) => (
            <label key={label} className="press btn btn-secondary min-w-14">
              <input type="radio" name={sizeGroup} value={label} checked={i === size} onChange={() => setSize(i)} className="sr-only" />{label}
            </label>
          ))}
        </div>
      </fieldset>
      {cart && (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3" role="group" aria-label="Jumlah">
            <Button className="icon-btn" aria-label="Kurangi" disabled={quantity === 1} onClick={() => setQuantity(quantity - 1)}><MenuIcon d="M5 12h14" /></Button>
            <span role="status" className="min-w-6 text-center text-lg font-semibold">{quantity}</span>
            <Button className="icon-btn" aria-label="Tambah" disabled={quantity === MAX_QUANTITY} onClick={() => setQuantity(quantity + 1)}><MenuIcon d="M5 12h14M12 5v14" /></Button>
          </div>
          <p className="text-right font-semibold">Total <span className="ml-2 font-display text-3xl font-normal">{dollars(Math.round(total * quantity * 100) / 100)}</span></p>
        </div>
      )}
      <CouponForm coupon={coupon} onChange={setCoupon} />
    </div>
  )
}
