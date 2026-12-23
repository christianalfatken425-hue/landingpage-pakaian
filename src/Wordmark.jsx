import { LETTERS, VIEW_BOX } from './letters'

export default function Wordmark({ className }) {
  return (
    <svg viewBox={VIEW_BOX.join(' ')} preserveAspectRatio="none" role="img" aria-label="UNKNOWN" className={className}>
      <path d={LETTERS} fillRule="evenodd" fill="currentColor" />
    </svg>
  )
}
