// Harga dalam dolar AS. Harga, diskon, ukuran, dan kupon masih contoh: ganti di sini, semua halaman ikut berubah.
export const hoodie = { name: 'Hoodie', price: 89 }
export const kargo = { name: 'Kargo', price: 110 }
export const sepatu = { name: 'Sepatu', price: 140 }

// id = nama gambar di public/hoodie, public/celana, dan public/sepatu; discount dalam persen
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
// price = harga ukuran terkecil; tiap naik satu ukuran bertambah sizeStep dolar. mirrored = ujung sepatu depannya di kanan
export const shoes = [
  { id: 'putih', name: 'Putih', price: 140, sizeStep: 5, title: 'Putih yang naikin outfit', text: 'Kaos polos dan jeans biasa pun langsung kelihatan niat. Biar sepatunya yang kerja.' },
  { id: 'hitam', name: 'Hitam', price: 130, sizeStep: 5, discount: 15, title: 'Kelas pagi, nongkrong malam', text: 'Satu sepatu hitam buat semua jadwalmu. Nggak perlu pulang dulu cuma buat ganti sepatu.' },
  { id: 'zaitun', mirrored: true, name: 'Zaitun', price: 110, sizeStep: 5, title: 'Kalem, tapi dilirik', text: 'Hijau zaitun, sol cokelat. Cukup beda buat ditanya beli di mana, cukup santai buat ke kampus.' },
  { id: 'khaki', mirrored: true, name: 'Khaki', price: 150, sizeStep: 5, discount: 20, title: 'Telat? Lari saja', text: 'Solnya bergerigi, modelnya kokoh. Dari parkiran sampai kelas di lantai empat, kamu tetap rapi.' },
]
export const sizes = ['S', 'M', 'L', 'XL']
export const shoeSizes = [40, 41, 42, 43, 44]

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

/** Total beberapa barang setelah diskon masing-masing, dan total sebelum diskon. */
export const bundlePrice = (items) => ({
  total: Math.round(items.reduce((sum, item) => sum + finalPrice(item), 0) * 100) / 100,
  before: items.reduce((sum, { price }) => sum + price, 0),
})

/** Barang dengan harga untuk ukuran ke-n; tanpa sizeStep semua ukuran sama harganya. */
export const atSize = (item, n) => ({ ...item, price: item.price + (item.sizeStep ?? 0) * n })

export const dollars = (amount) => `$${Number.isInteger(amount) ? amount : amount.toFixed(2)}`
