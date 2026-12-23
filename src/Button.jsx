import { useState } from 'react'

const PRESS_MS = 300

/** Tombol dengan sapuan warna; onClick baru jalan setelah sapuannya selesai. */
export default function Button({ className, onClick, children, ...props }) {
  const [pressed, setPressed] = useState(false)

  const press = () => {
    if (pressed) return
    setPressed(true)
    setTimeout(() => {
      setPressed(false)
      onClick()
    }, PRESS_MS)
  }

  return (
    <button type="button" className={`press ${className} ${pressed ? 'is-pressed' : ''}`} onClick={press} {...props}>
      {children}
    </button>
  )
}
