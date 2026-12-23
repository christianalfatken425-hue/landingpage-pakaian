export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches

export const scrollToId = (id) =>
  document.getElementById(id)?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' })
