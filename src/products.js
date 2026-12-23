// Harga dalam dolar AS. Harga, diskon, ukuran, dan kupon masih contoh: ganti di sini, semua halaman ikut berubah.
export const hoodie = { name: 'Hoodie', price: 89 }
export const kargo = { name: 'Kargo', price: 110 }
export const sepatu = { name: 'Sepatu', price: 140 }

// id = nama gambar di public/hoodie dan public/celana; discount dalam persen
export const hoodies = [
  { id: 'hitam', name: 'Hitam', price: 89 },
  { id: 'abu', name: 'Abu-abu', price: 89, discount: 20 },
  { id: 'krem', name: 'Krem', price: 89 },
  { id: 'cokelat', name: 'Cokelat', price: 95, discount: 30 },
  { id: 'marun', name: 'Marun', price: 95 },
  { id: 'zaitun', name: 'Zaitun', price: 89 },
  { id: 'sage', name: 'Hijau sage', price: 95, discount: 15 },
  { id: 'navy', name: 'Navy', price: 89 },
]
export const pants = [
  { id: 'hitam', name: 'Hitam', price: 120 },
  { id: 'krem', name: 'Krem', price: 110, discount: 25 },
  { id: 'zaitun', name: 'Zaitun', price: 115 },
  { id: 'khaki', name: 'Khaki', price: 110, discount: 15 },
  { id: 'abu', name: 'Abu-abu', price: 110 },
]
export const sizes = ['S', 'M', 'L', 'XL']

// shortcut: kode kupon terbaca di kode halaman, pindahkan pengecekannya ke server begitu ada pembayaran
const COUPONS = { UNKNOWN10: 10 }

/** Kupon yang cocok (huruf besar/kecil dan spasi di ujung diabaikan), atau null. */
export function findCoupon(input) {
  const code = input.trim().toUpperCase()
  return Object.hasOwn(COUPONS, code) ? { code, percent: COUPONS[code] } : null
}

/** Harga setelah diskon produk, lalu potongan kupon, dibulatkan ke sen. */
export const finalPrice = ({ price, discount = 0 }, couponPercent = 0) =>
  Math.round(price * (100 - discount) * (100 - couponPercent) / 100) / 100

export const dollars = (amount) => `$${Number.isInteger(amount) ? amount : amount.toFixed(2)}`
