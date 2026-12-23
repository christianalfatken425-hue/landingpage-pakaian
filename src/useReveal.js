import { useEffect } from 'react'

/** Elemen .reveal di dalam ref memudar masuk saat terlihat dan memudar keluar saat ditinggalkan, berulang. */
export default function useReveal(ref) {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((entry) => entry.target.classList.toggle('in', entry.isIntersecting)),
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
    )
    ref.current.querySelectorAll('.reveal').forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [ref])
}
