import { useEffect, useRef, useState } from 'react'
import Button from './Button'
import { createLiquid, DRIPS } from './liquid'
import { hoodies } from './products'
import { reducedMotion } from './scroll'
import { MenuIcon } from './Sidebar'
import useReveal from './useReveal'
import Wordmark from './Wordmark'

// Kunci = id hoodie di products.js; paper = warna kertas poster, dark = kainnya terang jadi tulisannya gelap,
// shot = flip (duo dibalik) atau solo (model depan dari dekat); tanpa shot = duo
const POSTERS = {
  hitam: { paper: '#ffffff', quote: 'Capek, tapi tetap datang.' },
  abu: { paper: '#f0f0ef', shot: 'solo', dark: true, quote: 'Lagi nggak mau ditanya. Cuma mau duduk.' },
  krem: { paper: '#d6d6d4', shot: 'flip', dark: true, quote: 'Pelan-pelan juga sampai.' },
  cokelat: { paper: '#ffffff', quote: 'Kangen rumah, belum bisa pulang.' },
  marun: { paper: '#ececeb', shot: 'flip', quote: 'Masih sayang, tapi sudah cukup.' },
  zaitun: { paper: '#ffffff', shot: 'solo', quote: 'Nggak ikut-ikutan. Nggak apa-apa.' },
  sage: { paper: '#e4e4e4', dark: true, quote: 'Hari ini napas dulu.' },
  navy: { paper: '#ffffff', shot: 'flip', quote: 'Jam dua pagi, kepala masih ramai.' },
}

const FONT_COLORS = ['#1a2cff', '#f0441c', '#0f7a4a', '#d81e5b', '#232322', '#e39a00', '#00788c', '#a3341a']

/** Lelehkan UNKNOWN di semua poster yang terlihat. Satu pelukis WebGL dipakai bergantian, karena browser membatasi jumlahnya. */
function meltWords(strip) {
  const source = document.createElement('canvas')
  const liquid = createLiquid(source, DRIPS)
  if (!liquid) return
  const words = [...strip.querySelectorAll('.poster-word')]
  const visible = new Set()
  let frame
  let elapsed = 0
  let last

  const tick = (now) => {
    if (last && !reducedMotion) elapsed += Math.min(now - last, 100) / 1000
    last = now
    for (const word of visible) {
      const canvas = word.querySelector('canvas')
      liquid.setInk(getComputedStyle(word).color.match(/[\d.]+/g).slice(0, 3).map((n) => n / 255))
      liquid.draw(elapsed + words.indexOf(word) * 7) // tiap poster menetes dengan pola sendiri
      const context = canvas.getContext('2d')
      context.clearRect(0, 0, canvas.width, canvas.height)
      context.drawImage(source, 0, 0)
      canvas.dataset.ready = ''
    }
    frame = requestAnimationFrame(tick)
  }

  const resizer = new ResizeObserver(() => {
    const [letters, canvas] = words[0].children
    const scale = 2 // selalu dua kali lipat supaya tepi hurufnya tajam
    const { offsetWidth, offsetHeight, offsetLeft } = canvas
    const { width, height } = letters.getBoundingClientRect()
    liquid.resize(offsetWidth * scale, offsetHeight * scale, [-offsetLeft, 0, width, height].map((n) => n * scale))
    words.forEach((word) => Object.assign(word.lastChild, { width: source.width, height: source.height }))
  })
  resizer.observe(words[0].lastChild)

  const viewer = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => visible[isIntersecting ? 'add' : 'delete'](target))
    cancelAnimationFrame(frame)
    last = undefined
    if (visible.size) frame = requestAnimationFrame(tick)
  })
  words.forEach((word) => viewer.observe(word))

  return () => {
    resizer.disconnect()
    viewer.disconnect()
    cancelAnimationFrame(frame)
    liquid.dispose()
  }
}

function Poster({ id, name, order, color, onEnter }) {
  const { paper, dark, shot, quote } = POSTERS[id]
  return (
    <li className={`poster reveal ${shot ?? ''}`} style={{ background: paper, '--d': `${(order % 4) * 100}ms` }} onPointerEnter={onEnter}>
      <div className="poster-word" style={{ color }} aria-hidden="true"><Wordmark className="size-full" /><canvas /></div>
      <div className="poster-front">
        <img src={`/poster/${id}-depan.webp`} width="336" height="960" loading="lazy" className="size-full" alt={`Model memakai hoodie ${name.toLowerCase()} dan celana kargo biru`} />
      </div>
      <div className={`poster-back ${dark ? 'text-ink' : 'text-white'}`}>
        {shot !== 'solo' && <img src={`/poster/${id}-belakang.webp`} width="736" height="1792" loading="lazy" className="size-full" alt="" />}
        <p>{quote}</p>
      </div>
      <p className="absolute right-[4cqw] bottom-[1.5cqh] poster-name font-mono text-[13px] text-ink">{name}</p>
    </li>
  )
}

export default function Fashion() {
  const section = useRef(null)
  const strip = useRef(null)
  const [colors, setColors] = useState(FONT_COLORS)
  useReveal(section)
  useEffect(() => meltWords(strip.current), [])

  /** Warna acak yang belum dipakai poster itu sendiri maupun poster di sebelahnya. */
  const recolor = (order) => setColors((now) => {
    const free = FONT_COLORS.filter((color) => !now.slice(Math.max(order - 1, 0), order + 2).includes(color))
    return now.with(order, free[Math.floor(Math.random() * free.length)])
  })

  /** Geser satu layar; di ujung deretan kembali ke ujung satunya. */
  const slide = (direction) => {
    const { scrollLeft, clientWidth, scrollWidth } = strip.current
    const end = scrollWidth - clientWidth
    const atEdge = direction > 0 ? scrollLeft > end - 2 : scrollLeft < 2
    const left = atEdge ? (direction > 0 ? 0 : end) : scrollLeft + direction * clientWidth
    strip.current.scrollTo({ left, behavior: reducedMotion ? 'auto' : 'smooth' })
  }

  return (
    <section ref={section} id="fashion" aria-label="Fashion" className="relative">
      <ul ref={strip} className="posters">
        {hoodies.map(({ id, name }, order) => <Poster key={id} id={id} name={name} order={order} color={colors[order]} onEnter={() => recolor(order)} />)}
      </ul>
      <Button className="icon-btn absolute! top-1/2 [@media(max-height:480px)]:top-[30%] left-3" aria-label="Poster sebelumnya" onClick={() => slide(-1)}><MenuIcon d="M15 5l-7 7 7 7" /></Button>
      <Button className="icon-btn absolute! top-1/2 [@media(max-height:480px)]:top-[30%] right-3" aria-label="Poster berikutnya" onClick={() => slide(1)}><MenuIcon d="M9 5l7 7-7 7" /></Button>
    </section>
  )
}
