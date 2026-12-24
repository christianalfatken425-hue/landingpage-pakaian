export const FRAMES = 12; // bingkai di *-putar.webp, sama dengan tools/potong-baju.py

/* Baju aktif tetap di tempat; tetangganya tergeser `push` px ke kiri/kanan. */
export const railOffset = (i, active, push) => (active < 0 ? 0 : Math.sign(i - active) * push);

/* Memilih dari posisi akhir (bukan elemen di bawah kursor) supaya tidak berkedip saat baju bergerak. */
export function pickItem(x, homes, active, front, push) {
  if (active >= 0 && Math.abs(x - homes[active]) <= front / 2) return active;
  const distance = (i) => Math.abs(x - homes[i] - railOffset(i, active, push));
  return homes.reduce((best, _, i) => (distance(i) < distance(best) ? i : best), 0);
}

/** Menghidupkan rel; mengembalikan fungsi pembersih. */
export function initRail(rail) {
  const items = [...rail.children].map((li) => ({
    li, link: li.querySelector('button'), side: li.querySelector('.side'), strip: li.querySelector('.side img'), front: li.querySelector('.front'),
    x: 0, vx: 0, turn: 0, vTurn: 0, swing: 0, vSwing: 0,
  }));
  if (!items.length) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let homes = [], front = 0, push = 0, active = -1, activeAtDown = -1, frame = 0, last = 0;

  function layout() {
    front = items[0].front.offsetHeight / 1.35;
    const n = items.length;
    const room = (rail.clientWidth / 2 - front * 1.03) / Math.max((n - 1) / 2 - 1, 0.5);
    const gap = Math.max(12, Math.min(front * 0.36, room));
    push = Math.max(0, front * 0.74 - gap);
    homes = items.map((_, i) => (i - (n - 1) / 2) * gap);
    wake();
  }

  function setActive(i) {
    if (i === active) return;
    active = i;
    items.forEach((it, k) => it.li.classList.toggle('is-active', k === i));
    wake();
  }

  function wake() {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function step(it, i, dt) {
    const dx = railOffset(i, active, push) - it.x;
    const dTurn = (i === active ? 1 : 0) - it.turn;
    it.vx += (dx * 260 - it.vx * 27) * dt;
    it.x += it.vx * dt;
    it.vTurn += (dTurn * 420 - it.vTurn * 38) * dt;
    it.turn += it.vTurn * dt;
    const lean = Math.max(-7, Math.min(7, it.vx * 0.025)); // ujung bawah tertinggal dari gantungan
    it.vSwing += ((lean - it.swing) * 130 - it.vSwing * 9) * dt;
    it.swing += it.vSwing * dt;
    return Math.abs(dx) + Math.abs(it.vx) + Math.abs(it.swing) + Math.abs(it.vSwing) > 0.1
      || Math.abs(dTurn) + Math.abs(it.vTurn) > 0.002;
  }

  function settle(it, i) {
    Object.assign(it, { x: railOffset(i, active, push), turn: i === active ? 1 : 0, swing: 0, vx: 0, vTurn: 0, vSwing: 0 });
  }

  function draw(it, i) {
    it.li.style.transform = `translateX(${homes[i] + it.x}px)`;
    it.link.style.transform = `rotate(${it.swing}deg)`;
    const frame = Math.max(0, Math.floor(it.turn * FRAMES + 0.001));
    const showSide = frame < FRAMES;
    if (showSide) it.strip.style.transform = `translateX(${-100 * frame / FRAMES}%)`;
    it.side.style.visibility = showSide ? '' : 'hidden';
    // Foto depan memudar masuk selama bingkai terakhir, jadi pergantiannya tidak meloncat.
    it.front.style.opacity = Math.max(0, Math.min(1, (it.turn - 1) * FRAMES + 1));
  }

  function tick(now) {
    const steps = Math.max(1, Math.min(12, Math.round((now - last) / 4)));
    last = now;
    let moving = false;
    if (!reduced.matches) for (let s = 0; s < steps; s++) moving = items.map((it, i) => step(it, i, 0.004)).some(Boolean);
    if (!moving) items.forEach(settle);
    items.forEach(draw);
    frame = moving ? requestAnimationFrame(tick) : 0;
  }

  function point(e) {
    const box = rail.getBoundingClientRect();
    setActive(pickItem(e.clientX - box.left - box.width / 2, homes, active, front, push));
  }

  rail.addEventListener('pointermove', point);
  rail.addEventListener('pointerdown', (e) => { activeAtDown = active; point(e); });
  rail.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') setActive(-1); });
  const pointOutside = (e) => { if (!rail.contains(e.target)) setActive(-1); };
  document.addEventListener('pointerdown', pointOutside);
  rail.addEventListener('focusin', (e) => {
    if (e.target.matches(':focus-visible')) setActive(items.findIndex((it) => it.li.contains(e.target)));
  });
  rail.addEventListener('focusout', (e) => { if (!rail.contains(e.relatedTarget)) setActive(-1); });
  rail.addEventListener('dragstart', (e) => e.preventDefault());
  // Layar sentuh: ketukan pertama memutar baju, ketukan kedua baru sampai ke onClick React. detail 0 = keyboard.
  rail.addEventListener('click', (e) => { if (e.detail && active !== activeAtDown) e.stopPropagation(); });

  rail.classList.add('is-ready');
  layout();
  const resize = new ResizeObserver(layout);
  resize.observe(rail);
  return () => {
    resize.disconnect();
    cancelAnimationFrame(frame);
    document.removeEventListener('pointerdown', pointOutside);
  };
}
