import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'

export default {
  plugins: [react(), tailwindcss()],
  // Tanpa ini Vite hanya mendengarkan di IPv6 (::1), sehingga 127.0.0.1 ditolak.
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
}
