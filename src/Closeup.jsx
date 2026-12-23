import { useId, useRef, useState } from 'react'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import Button from './Button'
import { MenuIcon } from './Sidebar'
import { dollars, finalPrice, findCoupon, sizes } from './products'
import { reducedMotion } from './scroll'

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

function Details({ item, kind, titleId }) {
  const sizeGroup = useId()
  const [coupon, setCoupon] = useState(null)
  const total = finalPrice(item, coupon?.percent)

  return (
    <div className="closeup-details grid w-full max-w-sm gap-6">
      <div>
        <h2 id={titleId} className="font-display text-[clamp(2.5rem,5vw,4.5rem)] leading-none uppercase">{kind} <span className="whitespace-nowrap">{item.name}</span></h2>
        <p className="mt-4 flex flex-wrap items-baseline gap-x-3">
          <span className="font-display text-4xl leading-none">{dollars(total)}</span>
          {total < item.price && <s className="text-lg"><span className="sr-only">Harga awal </span>{dollars(item.price)}</s>}
          {item.discount && <b>Diskon {item.discount}%</b>}
        </p>
      </div>
      <fieldset>
        <legend className="mb-2 font-semibold">Pilih ukuranmu</legend>
        <div className="flex flex-wrap gap-2">
          {sizes.map((size) => (
            <label key={size} className="press btn btn-secondary min-w-14">
              <input type="radio" name={sizeGroup} value={size} defaultChecked={size === 'M'} className="sr-only" />{size}
            </label>
          ))}
        </div>
      </fieldset>
      <CouponForm coupon={coupon} onChange={setCoupon} />
    </div>
  )
}

/** Dialog bening berisi satu baju dari dekat. `picked.from` = posisi baju di rel, tempat gambarnya mulai terbang; `at` = waktu klik, supaya kupon dan ukuran kembali ke awal. */
export default function Closeup({ picked, kind, folder }) {
  const titleId = useId()
  const dialog = useRef(null)
  const image = useRef(null)
  const close = () => dialog.current.close()

  useGSAP(() => {
    if (!picked) return
    dialog.current.showModal()
    dialog.current.scrollTop = 0
    if (reducedMotion) return
    const to = image.current.getBoundingClientRect()
    const { from } = picked
    gsap.from(image.current, {
      x: from.x + from.width / 2 - to.x - to.width / 2, y: from.y + from.height / 2 - to.y - to.height / 2,
      scale: from.height / to.height, duration: .7, ease: 'power3.inOut', clearProps: 'transform',
    })
    gsap.from('.closeup-details > *', { opacity: 0, y: 22, duration: .5, stagger: .08, delay: .4, ease: 'power3.out', clearProps: 'all' })
  }, { dependencies: [picked], scope: dialog, revertOnUpdate: true })

  return (
    <dialog ref={dialog} aria-labelledby={titleId} className="closeup text-ink">
      <Button className="icon-btn fixed! z-10 top-2 right-5 landscape:right-[3vw]" aria-label="Tutup" onClick={close}>
        <MenuIcon d="M6 6l12 12M18 6L6 18" />
      </Button>
      {picked && (
        <div className="grid min-h-full content-center items-center justify-items-center gap-x-[5vw] gap-y-4 px-5 py-16 landscape:grid-cols-[1.1fr_1fr] landscape:py-6 landscape:sm:justify-items-start"
          onClick={(e) => e.target === e.currentTarget && close()}>
          <img ref={image} src={`/${folder}/${picked.item.id}-depan.webp`} width="740" height="1000" alt={`${kind} ${picked.item.name}, tampak depan`}
            className="h-[46svh] w-auto max-w-full object-contain landscape:h-[min(88svh,60vw)] landscape:justify-self-end" />
          <Details key={picked.at} item={picked.item} kind={kind} titleId={titleId} />
        </div>
      )}
    </dialog>
  )
}
