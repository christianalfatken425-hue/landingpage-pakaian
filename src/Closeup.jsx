import { useId, useRef } from 'react'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import Button from './Button'
import Details from './Details'
import { MenuIcon } from './Sidebar'
import { sizes } from './products'
import { reducedMotion } from './scroll'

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
          <Details key={picked.at} item={picked.item} kind={kind} titleId={titleId} sizes={sizes} />
        </div>
      )}
    </dialog>
  )
}
