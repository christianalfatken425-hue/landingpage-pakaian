Buat sebuah cinematic editorial landing page dengan konsep **Cinematic Freeze Motion Poster** yang terinspirasi dari fashion campaign dan minimalist streetwear editorial.

**VISUAL DIRECTION:**
- Minimalist, monochromatic, modern editorial.
- Background berwarna light gray atau off-white.
- Typography besar, bold, condensed, dan berwarna abu-abu gelap.
- Komposisi visual seperti fashion campaign poster.
- Gunakan whitespace yang luas dan layout yang clean.

**HERO SECTION ANIMATION:**

1. Background menggunakan video loop yang memperlihatkan beberapa orang berjalan dari kiri ke kanan dan kanan ke kiri.
2. Buat efek motion blur pada orang-orang di background agar memberikan kesan pergerakan.
3. Subjek utama berada tepat di tengah layar dan harus benar-benar freeze atau static.
4. Pisahkan subjek utama dari background menggunakan transparent PNG atau image masking.
5. Subjek utama tidak boleh bergerak, mengalami blur, atau ikut terkena animasi background.
6. Tambahkan typography berukuran sangat besar di belakang subjek utama.
7. Typography muncul dengan efek vertical reveal menggunakan clip-path dan opacity.
8. Headline, description, dan CTA muncul secara berurutan menggunakan staggered animation.

**ANIMATION TIMELINE:**
- 0–1s: Background fade in.
- 1–2s: Background pedestrian video mulai berjalan.
- 2–3s: Giant typography reveal dari bawah ke atas.
- 3–3.5s: Headline fade in dan slide up.
- 3.5–4s: Description dan CTA muncul.
- Setelah selesai, background pedestrian tetap berjalan dalam infinite seamless loop.

**TECHNICAL REQUIREMENTS:**
- Gunakan React dan Tailwind CSS.
- Gunakan GSAP untuk mengatur animation timeline.
- Gunakan Framer Motion jika diperlukan untuk elemen UI.
- Background video harus autoplay, muted, loop, dan playsInline.
- Gunakan object-fit: cover.
- Pastikan model utama tetap berada di foreground dengan z-index yang tepat.
- Responsive untuk desktop, tablet, dan mobile.
- Hindari animasi berlebihan.
- Optimalkan video dan gambar agar performa tetap ringan.
- Tambahkan prefers-reduced-motion accessibility support.

Buat hasil akhir terasa seperti sebuah fashion campaign cinematic poster yang hidup, bukan website template biasa.
