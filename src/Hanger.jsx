import { useRef } from 'react'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { FRAMES } from './rail'
import { reducedMotion } from './scroll'

/** Sederet baju yang menghadap depan di kaitnya. Hanya saat `at` berganti, baju berputar ke samping, meluncur di batang, lalu berputar lagi ke depan. `slide` = lama meluncur (detik). */
export default function Hanger({ folder, items, at, slide }) {
  const strip = useRef(null)
  const pose = useRef({ at, turn: 1, swing: 0 }) // turn: 0 = menghadap samping, 1 = menghadap depan
  const turning = useRef(null)

  const draw = () => {
    const { at, turn, swing } = pose.current
    const css = {
      '--at': at, '--swing': `${swing}deg`,
      '--frame': Math.max(0, Math.min(FRAMES - 1, Math.floor(turn * FRAMES))),
      '--front': Math.max(0, Math.min(1, (turn - 1) * FRAMES + 1)), // foto depan memudar masuk selama bingkai terakhir
    }
    Object.entries(css).forEach(([name, value]) => strip.current.style.setProperty(name, value))
  }

  useGSAP(() => {
    const now = pose.current
    const lean = Math.sign(at - now.at) * 7 // ujung bawah tertinggal dari kaitnya
    if (reducedMotion || !lean) {
      now.at = at
      return draw()
    }
    turning.current?.kill()
    turning.current = gsap.timeline({ onUpdate: draw })
      .to(now, { turn: 0, duration: .35, ease: 'power2.in' }, 0)
      .to(now, { at, duration: slide, ease: 'power2.inOut' }, .2)
      .to(now, { swing: lean, duration: slide * .6, ease: 'sine.inOut' }, .2)
      .to(now, { turn: 1, duration: .8, ease: 'power2.out' }, slide)
      .to(now, { swing: 0, duration: 1.6, ease: 'elastic.out(1, .3)' }, slide + .05)
  }, { dependencies: [at] })

  return (
    <div className={`reel hanger reel-${folder}`}>
      <div ref={strip} className="reel-strip">
        {items.map(({ id }) => (
          <div key={id} className="hung">
            <span className="side"><img src={`/${folder}/${id}-putar.webp`} width="5760" height="680" loading="lazy" alt="" /></span>
            <img className="front" src={`/${folder}/${id}-depan.webp`} width="740" height="1000" loading="lazy" alt="" />
          </div>
        ))}
      </div>
    </div>
  )
}
