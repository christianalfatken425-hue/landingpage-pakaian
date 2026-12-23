import { useRef } from 'react'
import Button from './Button'
import { about, contacts, faq } from './info'

export function MenuIcon({ d }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}

/** Satu bagian yang bisa dibuka; membuka satu menutup yang lain. */
function Panel({ title, children }) {
  return (
    <details name="sidebar" className="border-b border-page/20 py-5">
      <summary className="sidebar-item font-display text-4xl uppercase">{title}</summary>
      <div className="pt-4 text-[15px] leading-relaxed text-page/80">{children}</div>
    </details>
  )
}

export default function Sidebar() {
  const dialog = useRef(null)
  const close = () => dialog.current.close()

  return (
    <>
      <Button className="icon-btn absolute! top-2 left-5 z-20 landscape:left-[3vw]" aria-label="Buka menu" aria-haspopup="dialog" onClick={() => dialog.current.showModal()}>
        <MenuIcon d="M4 7h16M4 12h16M4 17h10" />
      </Button>
      <dialog ref={dialog} aria-label="Menu" className="sidebar bg-night text-page" onClick={(e) => e.target === dialog.current && close()}>
        <div className="min-h-full px-6 py-3">
          <Button className="icon-btn" aria-label="Tutup menu" onClick={close}>
            <MenuIcon d="M6 6l12 12M18 6L6 18" />
          </Button>
          <div className="mt-8 border-t border-page/20">
            <Panel title="FAQ">
              <dl className="grid gap-4">
                {faq.map(({ question, answer }) => (
                  <div key={question}>
                    <dt className="font-semibold text-page">{question}</dt>
                    <dd>{answer}</dd>
                  </div>
                ))}
              </dl>
            </Panel>
            <Panel title="About us"><p>{about}</p></Panel>
            <Panel title="Contact">
              <dl className="grid gap-3">
                {contacts.map(({ label, value, href }) => (
                  <div key={label}>
                    <dt className="text-sm text-page/70">{label}</dt>
                    <dd className="text-lg font-semibold text-page">
                      {href ? <a href={href} className="underline-offset-4 hover:underline">{value}</a> : value}
                    </dd>
                  </div>
                ))}
              </dl>
            </Panel>
          </div>
        </div>
      </dialog>
    </>
  )
}
