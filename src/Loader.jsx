// Dimulai dari ujung kanan atas, supaya garisnya tergambar dari sana
const LOGO = 'M955 424C888 269 813 239 711 316C649 362 549 479 509 550C459 639 474 699 550 711C557 712 583 711 592 709C613 705 635 696 692 670C754 642 770 637 793 635C837 633 928 666 995 711C966 652 943 623 915 606C887 588 865 587 811 598C734 613 700 614 672 600C635 582 624 533 653 480C614 502 550 552 497 605C505 592 514 578 523 568C572 507 680 437 767 408C845 382 904 385 955 424Z'

/** Layar pembuka di atas langit-langit studio. Seluruh gerakannya diatur Hero.jsx. */
export default function Loader() {
  return (
    <div className="loader fixed inset-0 z-50 overflow-hidden" role="status">
      <span className="sr-only">Loading</span>
      <div className="loader-veil absolute inset-0 bg-page" />
      <div className="loader-sky absolute inset-0 grid place-items-center">
        <svg viewBox="470 265 535 455" className="loader-logo w-[clamp(90px,min(24vw,18svh),150px)] overflow-visible text-ink" aria-hidden="true">
          <path d={LOGO} className="loader-fill" fill="currentColor" opacity="0" />
          <path d={LOGO} className="loader-line" fill="none" stroke="currentColor" strokeWidth="8" strokeLinejoin="round" pathLength="1" strokeDasharray="1" strokeDashoffset="1" />
        </svg>
      </div>
    </div>
  )
}
